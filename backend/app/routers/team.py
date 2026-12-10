from datetime import UTC, datetime

from fastapi import APIRouter, HTTPException, status
from sqlalchemy import func, select

from app.deps import DbSession, OrgAdmin, Recruiter
from app.models import OrgRole, TeamInvite, User
from app.schemas import (
    MemberOut,
    MemberUpdate,
    OrgUpdate,
    TeamInviteIn,
    TeamInviteOut,
    TeamInvitePreview,
    TeamOut,
)

router = APIRouter(prefix="/team", tags=["team"])


def _aware(dt: datetime) -> datetime:
    return dt if dt.tzinfo else dt.replace(tzinfo=UTC)


def _team(db: DbSession, user: User) -> TeamOut:
    members = db.scalars(
        select(User).where(User.org_id == user.org_id).order_by(User.created_at)
    ).all()
    now = datetime.now(UTC)
    invites = [
        i
        for i in db.scalars(
            select(TeamInvite)
            .where(TeamInvite.org_id == user.org_id, TeamInvite.accepted_at.is_(None))
            .order_by(TeamInvite.created_at.desc())
        )
        if _aware(i.expires_at) > now
    ]
    can_see_tokens = user.org_role in (OrgRole.owner, OrgRole.admin)
    return TeamOut(
        org_id=user.org_id or "",
        org_name=user.org.name if user.org else "",
        members=[MemberOut.model_validate(m) for m in members],
        invites=[
            TeamInviteOut.model_validate(i).model_copy(
                update={} if can_see_tokens else {"token": ""}
            )
            for i in invites
        ],
    )


@router.get("", response_model=TeamOut)
def get_team(db: DbSession, user: Recruiter):
    return _team(db, user)


@router.patch("", response_model=TeamOut)
def rename_org(body: OrgUpdate, db: DbSession, user: OrgAdmin):
    user.org.name = body.name
    db.commit()
    return _team(db, user)


@router.post("/invites", response_model=TeamInviteOut, status_code=status.HTTP_201_CREATED)
def invite(body: TeamInviteIn, db: DbSession, user: OrgAdmin):
    if body.org_role == OrgRole.owner:
        raise HTTPException(status.HTTP_422_UNPROCESSABLE_CONTENT, "Invite as admin or member")
    email = body.email.lower()
    if db.scalar(select(User).where(func.lower(User.email) == email)):
        raise HTTPException(
            status.HTTP_409_CONFLICT, "Someone already has an account with this email"
        )
    inv = TeamInvite(org_id=user.org_id, email=email, org_role=body.org_role, invited_by_id=user.id)
    db.add(inv)
    db.commit()
    return inv


@router.delete("/invites/{invite_id}", status_code=status.HTTP_204_NO_CONTENT)
def revoke_invite(invite_id: str, db: DbSession, user: OrgAdmin):
    inv = db.get(TeamInvite, invite_id)
    if inv is None or inv.org_id != user.org_id:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Invite not found")
    db.delete(inv)
    db.commit()


def _member(db: DbSession, member_id: str, user: User) -> User:
    m = db.get(User, member_id)
    if m is None or m.org_id != user.org_id:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Member not found")
    if m.org_role == OrgRole.owner:
        raise HTTPException(status.HTTP_409_CONFLICT, "The owner's access can't be changed")
    return m


@router.patch("/members/{member_id}", response_model=MemberOut)
def change_role(member_id: str, body: MemberUpdate, db: DbSession, user: OrgAdmin):
    m = _member(db, member_id, user)
    if body.org_role == OrgRole.owner:
        raise HTTPException(status.HTTP_422_UNPROCESSABLE_CONTENT, "Choose admin or member")
    m.org_role = body.org_role
    db.commit()
    return m


@router.delete("/members/{member_id}", status_code=status.HTTP_204_NO_CONTENT)
def remove_member(member_id: str, db: DbSession, user: OrgAdmin):
    m = _member(db, member_id, user)
    if m.id == user.id:
        raise HTTPException(status.HTTP_409_CONFLICT, "You can't remove yourself")
    # Their tests stay with the team; the account loses access to it.
    m.org_id, m.org_role = None, None
    db.commit()


# Public: shown on the join page before the person signs up.
public = APIRouter(tags=["team"])


@public.get("/team-invites/{token}", response_model=TeamInvitePreview)
def preview_team_invite(token: str, db: DbSession):
    inv = db.scalar(select(TeamInvite).where(TeamInvite.token == token))
    if inv is None or inv.accepted_at or _aware(inv.expires_at) < datetime.now(UTC):
        raise HTTPException(status.HTTP_404_NOT_FOUND, "This invite has expired or was used")
    return TeamInvitePreview(
        org_name=inv.org.name, email=inv.email, invited_by=inv.invited_by.full_name
    )

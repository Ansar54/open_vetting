import time
from collections import defaultdict, deque
from datetime import UTC, datetime

from fastapi import APIRouter, HTTPException, Request, Response, status
from sqlalchemy import func, select

from app.config import get_settings
from app.deps import CurrentUser, DbSession
from app.models import Organization, OrgRole, Role, TeamInvite, User
from app.schemas import LoginIn, MeOut, SignupIn, TokenOut
from app.security import DUMMY_HASH, create_access_token, hash_password, verify_password

router = APIRouter(prefix="/auth", tags=["auth"])

# Small in-process limiter: 10 login attempts per IP+email per 5 minutes.
_WINDOW, _MAX = 300, 10
_attempts: dict[str, deque[float]] = defaultdict(deque)


def _rate_limit(key: str) -> None:
    now = time.monotonic()
    q = _attempts[key]
    while q and now - q[0] > _WINDOW:
        q.popleft()
    if len(q) >= _MAX:
        raise HTTPException(status.HTTP_429_TOO_MANY_REQUESTS, "Too many attempts, try later")
    q.append(now)


def _issue(response: Response, user: User) -> TokenOut:
    s = get_settings()
    token = create_access_token(user.id)
    response.set_cookie(
        s.cookie_name,
        token,
        max_age=s.access_token_minutes * 60,
        httponly=True,
        secure=s.cookie_secure,
        samesite="lax",
        path="/",
    )
    return TokenOut(access_token=token, user=me_out(user))


def me_out(user: User) -> MeOut:
    out = MeOut.model_validate(user)
    out.org_name = user.org.name if user.org else None
    return out


def _aware(dt: datetime) -> datetime:
    return dt if dt.tzinfo else dt.replace(tzinfo=UTC)


@router.post("/signup", response_model=TokenOut, status_code=status.HTTP_201_CREATED)
def signup(body: SignupIn, response: Response, db: DbSession) -> TokenOut:
    email = body.email.lower()
    if db.scalar(select(User).where(func.lower(User.email) == email)):
        raise HTTPException(status.HTTP_409_CONFLICT, "An account with this email already exists")
    user = User(
        email=email,
        full_name=body.full_name,
        password_hash=hash_password(body.password),
        role=body.role,
    )
    if body.role == Role.recruiter:
        if body.team_invite_token:
            invite = db.scalar(select(TeamInvite).where(TeamInvite.token == body.team_invite_token))
            if (
                invite is None
                or invite.accepted_at is not None
                or _aware(invite.expires_at) < datetime.now(UTC)
            ):
                raise HTTPException(status.HTTP_400_BAD_REQUEST, "This team invite is not valid")
            if invite.email.lower() != email:
                raise HTTPException(
                    status.HTTP_400_BAD_REQUEST, "Sign up with the email address that was invited"
                )
            user.org_id, user.org_role = invite.org_id, invite.org_role
            invite.accepted_at = datetime.now(UTC)
        else:
            if not body.company_name:
                raise HTTPException(
                    status.HTTP_422_UNPROCESSABLE_CONTENT, "company_name: Enter your company name"
                )
            user.org = Organization(name=body.company_name)
            user.org_role = OrgRole.owner
    db.add(user)
    db.commit()
    db.refresh(user)
    return _issue(response, user)


@router.post("/login", response_model=TokenOut)
def login(body: LoginIn, request: Request, response: Response, db: DbSession) -> TokenOut:
    email = body.email.lower()
    _rate_limit(f"{request.client.host if request.client else '?'}:{email}")
    user = db.scalar(select(User).where(func.lower(User.email) == email))
    if user is None:
        verify_password(body.password, DUMMY_HASH)
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Incorrect email or password")
    if not verify_password(body.password, user.password_hash):
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Incorrect email or password")
    return _issue(response, user)


@router.post("/logout", status_code=status.HTTP_204_NO_CONTENT)
def logout(response: Response) -> None:
    response.delete_cookie(get_settings().cookie_name, path="/")


@router.get("/me", response_model=MeOut)
def me(user: CurrentUser) -> MeOut:
    return me_out(user)


@router.post("/demo", response_model=TokenOut)
def demo_login(response: Response, db: DbSession) -> TokenOut:
    """One-click sign-in to the seeded demo workspace (only when DEMO_MODE is on)."""
    from app.seed import DEMO_EMAIL

    if not get_settings().demo_mode:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Demo is not enabled")
    user = db.scalar(select(User).where(User.email == DEMO_EMAIL))
    if user is None:
        raise HTTPException(status.HTTP_503_SERVICE_UNAVAILABLE, "Demo data is not loaded")
    return _issue(response, user)

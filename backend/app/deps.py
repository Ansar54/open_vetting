from typing import Annotated

from fastapi import Depends, HTTPException, Request, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy.orm import Session

from app.config import get_settings
from app.db import get_db
from app.models import OrgRole, Role, User
from app.security import decode_access_token

DbSession = Annotated[Session, Depends(get_db)]
_bearer = HTTPBearer(auto_error=False)


def get_current_user(
    request: Request,
    db: DbSession,
    creds: Annotated[HTTPAuthorizationCredentials | None, Depends(_bearer)],
) -> User:
    token = creds.credentials if creds else request.cookies.get(get_settings().cookie_name)
    user_id = decode_access_token(token) if token else None
    user = db.get(User, user_id) if user_id else None
    if user is None:
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Not authenticated")
    return user


CurrentUser = Annotated[User, Depends(get_current_user)]


def require_role(role: Role):
    def checker(user: CurrentUser) -> User:
        if user.role != role:
            raise HTTPException(status.HTTP_403_FORBIDDEN, f"Only {role.value}s can do this")
        return user

    return checker


Recruiter = Annotated[User, Depends(require_role(Role.recruiter))]
Candidate = Annotated[User, Depends(require_role(Role.candidate))]


def require_org_admin(user: Recruiter) -> User:
    if user.org_role not in (OrgRole.owner, OrgRole.admin):
        raise HTTPException(status.HTTP_403_FORBIDDEN, "Only team admins can do this")
    return user


OrgAdmin = Annotated[User, Depends(require_org_admin)]

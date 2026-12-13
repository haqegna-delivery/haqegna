"""Public interface of the identity module (DOC-07 §6.2 rule 1).

Other modules import only from this file.
"""

from haqegna.modules.identity.actions import confirm_action_code, send_action_code
from haqegna.modules.identity.deps import (
    ActiveCustomer,
    ActiveDriver,
    CustomerPrincipal,
    DriverPrincipal,
    IdentityServiceDep,
    PrincipalDep,
    build_identity_static,
)
from haqegna.modules.identity.directory import user_search, users_by_id
from haqegna.modules.identity.profiles import PROFILE_REQUIRED, ProfileDirectory, ProfileState
from haqegna.modules.identity.router import router
from haqegna.modules.identity.schemas import Language, OtpChallengeOut
from haqegna.modules.identity.service import (
    Principal,
    get_user,
    record_consents,
    session_principal,
    update_user_details,
)

__all__ = [
    "PROFILE_REQUIRED",
    "ActiveCustomer",
    "ActiveDriver",
    "CustomerPrincipal",
    "DriverPrincipal",
    "IdentityServiceDep",
    "Language",
    "OtpChallengeOut",
    "Principal",
    "PrincipalDep",
    "ProfileDirectory",
    "ProfileState",
    "build_identity_static",
    "confirm_action_code",
    "get_user",
    "record_consents",
    "router",
    "send_action_code",
    "session_principal",
    "update_user_details",
    "user_search",
    "users_by_id",
]

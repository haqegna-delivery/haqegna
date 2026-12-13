"""Public interface of the dispatch module (DOC-07 §6.2 rule 1).

Other modules import only from this file.
"""

from haqegna.modules.dispatch.admin_router import router as admin_router
from haqegna.modules.dispatch.engine import TickResult, tick
from haqegna.modules.dispatch.router import router

__all__ = [
    "TickResult",
    "admin_router",
    "router",
    "tick",
]

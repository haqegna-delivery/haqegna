"""Public interface of the reporting module (DOC-07 §6.2 rule 1).

Other modules import only from this file.
"""

from haqegna.modules.reporting.finance import router as finance_router
from haqegna.modules.reporting.router import router

__all__ = [
    "finance_router",
    "router",
]

"""Public interface of the realtime module (DOC-07 §6.2 rule 1).

Other modules import only from this file.
"""

from haqegna.modules.realtime.router import router
from haqegna.modules.realtime.socket import websocket_endpoint

__all__ = ["router", "websocket_endpoint"]

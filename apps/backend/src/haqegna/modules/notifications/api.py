"""Public interface of the notifications module (DOC-07 §6.2 rule 1).

Other modules import only from this file.
"""

from haqegna.modules.notifications.router import router
from haqegna.modules.notifications.routing import ReceiverLinks
from haqegna.modules.notifications.service import Delivery, process_outbox, render, send_queued_sms

__all__ = ["Delivery", "ReceiverLinks", "process_outbox", "render", "router", "send_queued_sms"]

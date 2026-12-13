"""SMS delivery (DOC-17 §5). Haqegna generates and verifies OTPs itself; a provider only
sends text. Real providers are added in Phase 6; no adapter reports success it did not get."""

from haqegna.integrations.sms.base import SmsConfigError, SmsDeliveryError, SmsSender
from haqegna.integrations.sms.factory import sms_sender_from_settings

__all__ = ["SmsConfigError", "SmsDeliveryError", "SmsSender", "sms_sender_from_settings"]

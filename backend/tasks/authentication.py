
import logging
import jwt

from jwt import PyJWKClient
from jwt.exceptions import PyJWTError

from django.contrib.auth import get_user_model

from rest_framework.authentication import BaseAuthentication
from rest_framework.exceptions import AuthenticationFailed


logger = logging.getLogger(__name__)


SUPABASE_URL = "https://behqonntlderpsqsvulq.supabase.co"

SUPABASE_ISSUER = f"{SUPABASE_URL}/auth/v1"

SUPABASE_JWKS_URL = (
    f"{SUPABASE_URL}/auth/v1/.well-known/jwks.json"
)

jwks_client = PyJWKClient(SUPABASE_JWKS_URL)

User = get_user_model()


class SupabaseAuthentication(BaseAuthentication):

    def authenticate(self, request):

        authorization = request.headers.get("Authorization")

        if not authorization:
            return None

        parts = authorization.split()

        if len(parts) != 2 or parts[0].lower() != "bearer":
            raise AuthenticationFailed(
                "Invalid authorization header."
            )

        token = parts[1]

        try:
            signing_key = jwks_client.get_signing_key_from_jwt(token)

            claims = jwt.decode(
                token,
                signing_key.key,
                algorithms=["ES256", "RS256"],
                audience="authenticated",
                issuer=SUPABASE_ISSUER,
            )

            supabase_user_id = claims.get("sub")

            if not supabase_user_id:
                raise AuthenticationFailed(
                    "Supabase user ID is missing."
                )

            email = claims.get("email", "")

            # Read role from user_metadata (set during registration)
            user_metadata = claims.get("user_metadata", {})
            if not isinstance(user_metadata, dict):
                user_metadata = {}

            user_role = user_metadata.get("role")

            user, created = User.objects.get_or_create(
                username=f"supabase_{supabase_user_id}",
                defaults={
                    "email": email,
                    "is_active": True,
                },
            )

            if not user.is_active:
                raise AuthenticationFailed(
                    "This account is inactive."
                )

            return (user, {"sub": supabase_user_id, "email": email, "role": user_role, "app_metadata": {"role": user_role}, "user_metadata": user_metadata})

        except AuthenticationFailed:
            raise

        except PyJWTError:
            logger.exception(
                "Supabase JWT verification failed"
            )
            raise AuthenticationFailed(
                "Invalid or expired Supabase access token."
            )

        except Exception:
            logger.exception(
                "Supabase authentication verification failed"
            )
            raise AuthenticationFailed(
                "Could not verify Supabase access token."
            )

    def authenticate_header(self, request):
        return "Bearer"

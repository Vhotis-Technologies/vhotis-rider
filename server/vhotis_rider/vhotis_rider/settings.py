import os
from pathlib import Path
from datetime import timedelta
import dj_database_url
from google.oauth2 import service_account

# Build paths inside the project like this: BASE_DIR / 'subdir'.
BASE_DIR = Path(__file__).resolve().parent.parent
SECRET_KEY = os.getenv('DJANGO_SECRET_KEY')

VHOTIS_ENV = os.getenv('VHOTIS_ENV', 'production').strip().lower()
IS_STAGING = VHOTIS_ENV == 'staging' or os.getenv('IS_STAGING') == 'True'

REDIS_HOST = os.getenv('REDIS_HOST', 'staging_shared_redis' if IS_STAGING else 'shared_redis')
RABBITMQ_HOST = os.getenv('RABBITMQ_HOST', 'staging_rabbitmq' if IS_STAGING else 'rabbitmq')

# Channels group membership must not share a Redis DB with the cache.
# Taken indexes: main 0/2/4/6, support 1/3/5/7, rider presence 8.
# Rider cache and Celery results stay on 0 (key prefix vhotis_rider).
REDIS_DB_CHANNELS = 9

BASE_URL = os.getenv('BASE_URL')
ALLOWED_ORIGINS = [BASE_URL, 'https://60bb-51-37-143-144.ngrok-free.app']
CSRF_TRUSTED_ORIGINS = [BASE_URL, 'https://60bb-51-37-143-144.ngrok-free.app']
DEBUG = os.getenv('DEBUG') == 'True'
ALLOWED_HOSTS = [os.getenv('ALLOWED_HOSTS'),'60bb-51-37-143-144.ngrok-free.app']  
CORS_ALLOW_ORIGINS = [BASE_URL, 'https://60bb-51-37-143-144.ngrok-free.app']

INSTALLED_APPS = [
    'django.contrib.admin',
    'django.contrib.auth',
    'django.contrib.contenttypes',
    'django.contrib.sessions',
    'django.contrib.messages',
    'django.contrib.staticfiles',
    'corsheaders',

    'main',
    'rest_framework',
    'rest_framework_simplejwt',
    'rest_framework_simplejwt.token_blacklist',
    'storages',
    'channels',
    'channels_redis',
]

MIDDLEWARE = [
    'corsheaders.middleware.CorsMiddleware',
    'django.middleware.common.CommonMiddleware',
    'django.middleware.security.SecurityMiddleware',
    'django.contrib.sessions.middleware.SessionMiddleware',
    'django.middleware.csrf.CsrfViewMiddleware',
    'django.contrib.auth.middleware.AuthenticationMiddleware',
    'django.contrib.messages.middleware.MessageMiddleware',
    'django.middleware.clickjacking.XFrameOptionsMiddleware',
]

ROOT_URLCONF = 'vhotis_rider.urls'

TEMPLATES = [
    {
        'BACKEND': 'django.template.backends.django.DjangoTemplates',
        'DIRS': [],
        'APP_DIRS': True,
        'OPTIONS': {
            'context_processors': [
                'django.template.context_processors.debug',
                'django.template.context_processors.request',
                'django.contrib.auth.context_processors.auth',
                'django.contrib.messages.context_processors.messages',
            ],
        },
    },
]

WSGI_APPLICATION = 'vhotis_rider.wsgi.application'
# With channels installed, runserver serves this ASGI app (HTTP and WebSocket).
ASGI_APPLICATION = 'vhotis_rider.asgi.application'


# Database
# https://docs.djangoproject.com/en/5.1/ref/settings/#databases

_database_url = os.getenv('DATABASE_URL')
_database_ssl_env = os.getenv('DATABASE_SSL_REQUIRE')
if _database_ssl_env is not None:
    _database_ssl = _database_ssl_env.strip().lower() in ('1', 'true', 'yes')
else:
    _database_ssl = not IS_STAGING

DATABASES = {
    'default': dj_database_url.parse(
        _database_url,
        conn_max_age=600,
        ssl_require=_database_ssl,
    )
}


# Password validation
# https://docs.djangoproject.com/en/5.1/ref/settings/#auth-password-validators

AUTH_PASSWORD_VALIDATORS = [
    {
        'NAME': 'django.contrib.auth.password_validation.UserAttributeSimilarityValidator',
    },
    {
        'NAME': 'django.contrib.auth.password_validation.MinimumLengthValidator',
    },
    {
        'NAME': 'django.contrib.auth.password_validation.CommonPasswordValidator',
    },
    {
        'NAME': 'django.contrib.auth.password_validation.NumericPasswordValidator',
    },
]

STATIC_URL = '/static/'
STATIC_ROOT = os.path.join(BASE_DIR, 'staticfiles')

# Default primary key field type
# https://docs.djangoproject.com/en/5.1/ref/settings/#default-auto-field

DEFAULT_AUTO_FIELD = 'django.db.models.BigAutoField'

# Channels group/channel bookkeeping. Own DB so a cache flush cannot drop it.
CHANNEL_LAYERS = {
    "default": {
        "BACKEND": "channels_redis.core.RedisChannelLayer",
        "CONFIG": {
            "hosts": [{"host": REDIS_HOST, "port": 6379, "db": REDIS_DB_CHANNELS}],
        },
    },
}
# Redis Cache Configuration
CACHES = {
    "default": {
        "BACKEND": "django_redis.cache.RedisCache",
        "LOCATION": f"redis://{REDIS_HOST}:6379/0",
        "OPTIONS": {
            "CLIENT_CLASS": "django_redis.client.DefaultClient",
        },
        "KEY_PREFIX": "vhotis_rider"
    }
}

CHANNELS_WS_PROTOCOLS = ["websocket"]

REST_FRAMEWORK = {
    'DEFAULT_AUTHENTICATION_CLASSES': (
        'rest_framework_simplejwt.authentication.JWTAuthentication',
    ),
    'DEFAULT_RENDERER_CLASSES': (
        'rest_framework.renderers.JSONRenderer',
        'rest_framework.renderers.BrowsableAPIRenderer',
    ),
    'DEFAULT_PERMISSION_CLASSES': (
        'rest_framework.permissions.IsAuthenticated',
    ),
    'DEFAULT_PARSER_CLASSES': (
        'rest_framework.parsers.MultiPartParser',
        'rest_framework.parsers.FormParser',
        'rest_framework.parsers.JSONParser',
    ),
}

EMAIL_BACKEND = 'django.core.mail.backends.smtp.EmailBackend'
EMAIL_HOST = 'smtp.gmail.com'
EMAIL_PORT = 587
EMAIL_USE_TLS = True
EMAIL_HOST_USER = 'giftezraifeanyi@gmail.com'  
EMAIL_HOST_PASSWORD='xrvwbgbybygbyoiq'  
DEFAULT_FROM_EMAIL = 'giftezraifeanyi@gmail.com'  
AUTHENTICATION_BACKENDS = ['django.contrib.auth.backends.ModelBackend']

SIMPLE_JWT = {
    "ACCESS_TOKEN_LIFETIME": timedelta(minutes=5),
    "REFRESH_TOKEN_LIFETIME": timedelta(days=120),
    "ROTATE_REFRESH_TOKENS": True,
    "BLACKLIST_AFTER_ROTATION": True,
    "UPDATE_LAST_LOGIN": False,

    "ALGORITHM": "HS256",
    "SIGNING_KEY": SECRET_KEY,
    "VERIFYING_KEY": "",
    "AUDIENCE": None,
    "ISSUER": None,
    "JSON_ENCODER": None,
    "JWK_URL": None,
    "LEEWAY": 0,

    "AUTH_HEADER_TYPES": ("Bearer",),
    "AUTH_HEADER_NAME": "HTTP_AUTHORIZATION",
    "USER_ID_FIELD": "id",
    "USER_ID_CLAIM": "user_id",
    "USER_AUTHENTICATION_RULE": "rest_framework_simplejwt.authentication.default_user_authentication_rule",
    "AUTH_TOKEN_CLASSES": ("rest_framework_simplejwt.tokens.AccessToken",),
    "TOKEN_TYPE_CLAIM": "token_type",
    "TOKEN_USER_CLASS": "rest_framework_simplejwt.models.TokenUser",
    "JTI_CLAIM": "jti",
    "SLIDING_TOKEN_REFRESH_EXP_CLAIM": "refresh_exp",
    "SLIDING_TOKEN_LIFETIME": timedelta(minutes=5),
    "SLIDING_TOKEN_REFRESH_LIFETIME": timedelta(days=1),
    "TOKEN_OBTAIN_SERIALIZER": "rest_framework_simplejwt.serializers.TokenObtainPairSerializer",
    "TOKEN_REFRESH_SERIALIZER": "rest_framework_simplejwt.serializers.TokenRefreshSerializer",
    "TOKEN_VERIFY_SERIALIZER": "rest_framework_simplejwt.serializers.TokenVerifySerializer",
    "TOKEN_BLACKLIST_SERIALIZER": "rest_framework_simplejwt.serializers.TokenBlacklistSerializer",
    "SLIDING_TOKEN_OBTAIN_SERIALIZER": "rest_framework_simplejwt.serializers.TokenObtainSlidingSerializer",
    "SLIDING_TOKEN_REFRESH_SERIALIZER": "rest_framework_simplejwt.serializers.TokenRefreshSlidingSerializer",
}


LANGUAGE_CODE = 'en-us'
TIME_ZONE = 'Europe/London'
USE_I18N = True
USE_TZ = True

# Celery Configuration
CELERY_BROKER_URL = os.getenv(
    'CELERY_BROKER_URL',
    f'amqp://guest:guest@{RABBITMQ_HOST}:5672//',
)
CELERY_RESULT_BACKEND = os.getenv(
    'CELERY_RESULT_BACKEND',
    f'redis://{REDIS_HOST}:6379/0',
)
CELERY_ACCEPT_CONTENT = ['json']
CELERY_TASK_SERIALIZER = 'json'
CELERY_RESULT_SERIALIZER = 'json'
CELERY_TIMEZONE = TIME_ZONE
CELERY_BROKER_CONNECTION_RETRY_ON_STARTUP = True

# Celery Task Queue Configuration - Same queue names as production so main ↔ rider routing stays aligned.
CELERY_TASK_DEFAULT_QUEUE = 'rider_tasks'
CELERY_TASK_DEFAULT_EXCHANGE = 'rider_exchange'
CELERY_TASK_DEFAULT_ROUTING_KEY = 'rider.task'
CELERY_TASK_ROUTES = {}

# RabbitMQ Configuration for Inter-App Communication
RABBITMQ_URL = os.getenv(
    'RABBITMQ_URL',
    f'amqp://guest:guest@{RABBITMQ_HOST}:5672//',
)
RABBITMQ_PORT = int(os.getenv('RABBITMQ_PORT', 5672))
RABBITMQ_USER = os.getenv('RABBITMQ_USER', 'guest')
RABBITMQ_PASSWORD = os.getenv('RABBITMQ_PASSWORD', 'guest')
RABBITMQ_VHOST = os.getenv('RABBITMQ_VHOST', '/')

# RabbitMQ Queues (must match main app configuration)
RABBITMQ_QUEUES = {
    'RIDER_ORDERS_NEW': 'rider.orders.new',
    'RIDER_ORDERS_STATUS': 'rider.orders.status',
    'RIDER_ORDERS_CANCEL': 'rider.orders.cancel',
    'RIDER_CODE_VERIFICATION': 'rider.code.verification',
    'RIDER_CODE_VERIFICATION_RESPONSE': 'rider.code.verification.response',
    'MAIN_ORDERS_UPDATES': 'main.orders.updates',
    'CHAT_MESSAGES': 'chat.messages',
    'CALL_REQUESTS': 'call.requests',
}

# RabbitMQ Exchanges (must match main app configuration)
RABBITMQ_EXCHANGES = {
    'ORDERS': 'orders_exchange',
    'DIRECT': 'direct_exchange',
}

# RabbitMQ Routing Keys (must match main app configuration)
RABBITMQ_ROUTING_KEYS = {
    'NEW_ORDER': 'new_order',
    'ORDER_UPDATE': 'order_update',
    'ORDER_CANCEL': 'order_cancel',
    'STATUS_UPDATE': 'status_update',
    'DELIVERY_CONFIRM': 'delivery_confirm',
    'CODE_VERIFY_REQUEST': 'code_verify_request',
    'CODE_VERIFY_RESPONSE': 'code_verify_response',
}

REDIS_URL = os.getenv('REDIS_URL', f'redis://{REDIS_HOST}:6379/0')

# Live rider positions shared with Vhotis Ops. Database 8 sits outside the
# cache indexes (main 0/2/4/6, support 1/3/5/7, rider channels 9) so a cache
# flush does not drop the fleet. The support service reads this same URL.
PRESENCE_REDIS_URL = os.getenv(
    'PRESENCE_REDIS_URL',
    f'redis://{REDIS_HOST}:6379/8',
)

# Staging and production: Google Cloud Storage (same env pattern as main app).
if IS_STAGING:
    GS_CREDENTIALS_PATH = os.path.join(BASE_DIR, 'vhotis-4adb6-135d799ed250.json')
    GS_CREDENTIALS = service_account.Credentials.from_service_account_file(
        GS_CREDENTIALS_PATH,
        scopes=['https://www.googleapis.com/auth/cloud-platform'],
    )
    GS_BUCKET_NAME_STAGING = os.getenv('GS_BUCKET_NAME_STAGING')
    GS_PROJECT_ID_STAGING = os.getenv('GS_PROJECT_ID_STAGING')
    GS_LOCATION_STAGING = os.getenv('GS_LOCATION_STAGING')
    STORAGES = {
        'default': {
            'BACKEND': 'storages.backends.gcloud.GoogleCloudStorage',
            'OPTIONS': {
                'bucket_name': GS_BUCKET_NAME_STAGING,
                'location': GS_LOCATION_STAGING,
                'credentials': GS_CREDENTIALS,
                'default_acl': None,
            },
        },
        'staticfiles': {
            'BACKEND': 'django.contrib.staticfiles.storage.StaticFilesStorage',
        },
    }
    MEDIA_URL = f'https://storage.googleapis.com/{GS_BUCKET_NAME_STAGING}/{GS_LOCATION_STAGING}/'
else:
    CREDENTIALS_PATH = os.path.join(BASE_DIR, 'vhotis-4adb6-135d799ed250.json')
    GS_CREDENTIALS = service_account.Credentials.from_service_account_file(
        CREDENTIALS_PATH,
        scopes=['https://www.googleapis.com/auth/cloud-platform'],
    )
    GS_BUCKET_NAME = os.getenv('GS_BUCKET_NAME')
    GS_PROJECT_ID = os.getenv('GS_PROJECT_ID')
    GS_LOCATION = os.getenv('GS_LOCATION')
    STORAGES = {
        'default': {
            'BACKEND': 'storages.backends.gcloud.GoogleCloudStorage',
            'OPTIONS': {
                'bucket_name': GS_BUCKET_NAME,
                'location': GS_LOCATION,
                'credentials': GS_CREDENTIALS,
                'default_acl': None,
            },
        },
        'staticfiles': {
            'BACKEND': 'django.contrib.staticfiles.storage.StaticFilesStorage',
        },
    }
    MEDIA_URL = f'https://storage.googleapis.com/{GS_BUCKET_NAME}/{GS_LOCATION}/'

CACHE_TTL = 60 * 15

# Create the auth user model
AUTH_USER_MODEL = 'main.User'
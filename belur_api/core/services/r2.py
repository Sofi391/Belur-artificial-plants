import logging

import boto3
from botocore.config import Config
from botocore.exceptions import ClientError
from django.conf import settings

logger = logging.getLogger(__name__)

MAX_FILE_SIZE = 5 * 1024 * 1024  # 5 MB
PRESIGN_EXPIRY = 300


def get_r2_client():
    return boto3.client(
        service_name="s3",
        endpoint_url=settings.R2_ENDPOINT_URL,
        aws_access_key_id=settings.R2_ACCESS_KEY_ID,
        aws_secret_access_key=settings.R2_SECRET_ACCESS_KEY,
        region_name="auto",
        config=Config(
            signature_version="s3v4",
            connect_timeout=5,
            read_timeout=15,
            retries={"max_attempts": 3, "mode": "standard"},
        ),
    )


def generate_upload_url(object_key: str, content_type: str) -> str:
    client = get_r2_client()
    return client.generate_presigned_url(
        "put_object",
        Params={
            "Bucket": settings.R2_BUCKET_NAME,
            "Key": object_key,
            "ContentType": content_type,
        },
        ExpiresIn=PRESIGN_EXPIRY,
    )


def verify_object(object_key: str, expected_content_type: str) -> dict:
    client = get_r2_client()
    head = client.head_object(Bucket=settings.R2_BUCKET_NAME, Key=object_key)
    actual_ct = head.get("ContentType", "")
    if actual_ct != expected_content_type:
        raise ValueError(
            f"Content-Type mismatch: expected {expected_content_type}, got {actual_ct}"
        )
    size = head.get("ContentLength", 0)
    if size <= 0:
        raise ValueError("Uploaded file is empty")
    if size > MAX_FILE_SIZE:
        raise ValueError(f"File size {size} exceeds limit of {MAX_FILE_SIZE} bytes")
    return {"content_type": actual_ct, "size": size}


def delete_object(object_key: str) -> None:
    client = get_r2_client()
    client.delete_object(Bucket=settings.R2_BUCKET_NAME, Key=object_key)


def object_exists(object_key: str) -> bool:
    client = get_r2_client()
    try:
        client.head_object(Bucket=settings.R2_BUCKET_NAME, Key=object_key)
        return True
    except ClientError as exc:
        error_code = exc.response.get("Error", {}).get("Code")
        if error_code in ("404", "NoSuchKey", "NotFound"):
            return False
        raise

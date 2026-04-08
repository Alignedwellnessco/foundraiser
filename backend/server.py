from dotenv import load_dotenv
load_dotenv()

from fastapi import FastAPI, APIRouter, HTTPException, Request, Response, Depends
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
from bson import ObjectId
import os
import logging
import bcrypt
import jwt
import secrets
import asyncio
import resend
from pathlib import Path
from pydantic import BaseModel, Field, EmailStr
from typing import List, Optional
import uuid
from datetime import datetime, timezone, timedelta
import httpx

# Configure logging
logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(name)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# JWT Configuration
JWT_ALGORITHM = "HS256"

def get_jwt_secret() -> str:
    return os.environ["JWT_SECRET"]

# Resend configuration
resend.api_key = os.environ.get("RESEND_API_KEY", "")
SENDER_EMAIL = os.environ.get("SENDER_EMAIL", "onboarding@resend.dev")

# Create the main app
app = FastAPI(title="Livegood Fundraiser Platform")

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")

# ==================== MODELS ====================

class UserCreate(BaseModel):
    email: EmailStr
    password: str
    name: str
    role: str = "fundraiser"

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class UserResponse(BaseModel):
    user_id: str
    email: str
    name: str
    role: str
    created_at: datetime
    organization_name: Optional[str] = None
    cause_description: Optional[str] = None
    phone: Optional[str] = None
    is_approved: bool = False
    total_earnings: float = 0.0

class FundraiserCreate(BaseModel):
    email: EmailStr
    password: str
    name: str
    organization_name: str
    cause_description: str
    phone: Optional[str] = None
    referral_code: Optional[str] = None  # Code of the fundraiser who referred them

class FundraiserUpdate(BaseModel):
    name: Optional[str] = None
    organization_name: Optional[str] = None
    cause_description: Optional[str] = None
    phone: Optional[str] = None
    is_approved: Optional[bool] = None

class EarningCreate(BaseModel):
    fundraiser_id: str
    amount: float
    description: str
    source: str = "commission"

class EarningResponse(BaseModel):
    earning_id: str
    fundraiser_id: str
    amount: float
    description: str
    source: str
    created_at: datetime

class ForgotPasswordRequest(BaseModel):
    email: EmailStr

class ResetPasswordRequest(BaseModel):
    token: str
    new_password: str

# ==================== PASSWORD UTILITIES ====================

def hash_password(password: str) -> str:
    salt = bcrypt.gensalt()
    hashed = bcrypt.hashpw(password.encode("utf-8"), salt)
    return hashed.decode("utf-8")

def verify_password(plain_password: str, hashed_password: str) -> bool:
    return bcrypt.checkpw(plain_password.encode("utf-8"), hashed_password.encode("utf-8"))

# ==================== JWT UTILITIES ====================

def create_access_token(user_id: str, email: str) -> str:
    payload = {
        "sub": user_id,
        "email": email,
        "exp": datetime.now(timezone.utc) + timedelta(minutes=15),
        "type": "access"
    }
    return jwt.encode(payload, get_jwt_secret(), algorithm=JWT_ALGORITHM)

def create_refresh_token(user_id: str) -> str:
    payload = {
        "sub": user_id,
        "exp": datetime.now(timezone.utc) + timedelta(days=7),
        "type": "refresh"
    }
    return jwt.encode(payload, get_jwt_secret(), algorithm=JWT_ALGORITHM)

# ==================== AUTH HELPER ====================

async def get_current_user(request: Request) -> dict:
    token = request.cookies.get("access_token")
    if not token:
        auth_header = request.headers.get("Authorization", "")
        if auth_header.startswith("Bearer "):
            token = auth_header[7:]
    if not token:
        raise HTTPException(status_code=401, detail="Not authenticated")
    try:
        payload = jwt.decode(token, get_jwt_secret(), algorithms=[JWT_ALGORITHM])
        if payload.get("type") != "access":
            raise HTTPException(status_code=401, detail="Invalid token type")
        user = await db.users.find_one({"user_id": payload["sub"]}, {"_id": 0})
        if not user:
            raise HTTPException(status_code=401, detail="User not found")
        user.pop("password_hash", None)
        return user
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expired")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid token")

async def get_admin_user(request: Request) -> dict:
    user = await get_current_user(request)
    if user.get("role") != "admin":
        raise HTTPException(status_code=403, detail="Admin access required")
    return user

# ==================== EMAIL UTILITIES ====================

async def send_welcome_email(email: str, name: str):
    if not resend.api_key:
        logger.info(f"Email not configured. Would send welcome email to {email}")
        return
    
    html_content = f"""
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h1 style="color: #1C3325;">Welcome to Livegood Fundraisers, {name}!</h1>
        <p>Thank you for registering with our platform. You're now part of a community dedicated to making a difference through health and wellness.</p>
        <p>Your registration is pending approval. Once approved, you'll be able to start earning commissions for your cause.</p>
        <p>Best regards,<br>The Livegood Fundraisers Team</p>
    </div>
    """
    
    params = {
        "from": SENDER_EMAIL,
        "to": [email],
        "subject": "Welcome to Livegood Fundraisers!",
        "html": html_content
    }
    
    try:
        await asyncio.to_thread(resend.Emails.send, params)
        logger.info(f"Welcome email sent to {email}")
    except Exception as e:
        logger.error(f"Failed to send welcome email: {e}")

async def send_approval_email(email: str, name: str, approved: bool):
    if not resend.api_key:
        logger.info(f"Email not configured. Would send approval email to {email}")
        return
    
    subject = "Your Fundraiser Account Has Been Approved!" if approved else "Fundraiser Account Status Update"
    content = f"""
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h1 style="color: #1C3325;">Hello {name},</h1>
        {"<p>Great news! Your fundraiser account has been approved. You can now start earning commissions for your cause!</p>" if approved else "<p>Your fundraiser account status has been updated. Please contact support for more information.</p>"}
        <p>Best regards,<br>The Livegood Fundraisers Team</p>
    </div>
    """
    
    params = {
        "from": SENDER_EMAIL,
        "to": [email],
        "subject": subject,
        "html": content
    }
    
    try:
        await asyncio.to_thread(resend.Emails.send, params)
        logger.info(f"Approval email sent to {email}")
    except Exception as e:
        logger.error(f"Failed to send approval email: {e}")

# ==================== BRUTE FORCE PROTECTION ====================

async def check_brute_force(ip: str, email: str) -> bool:
    identifier = f"{ip}:{email}"
    attempt = await db.login_attempts.find_one({"identifier": identifier}, {"_id": 0})
    if attempt:
        if attempt.get("locked_until"):
            locked_until = attempt["locked_until"]
            if isinstance(locked_until, str):
                locked_until = datetime.fromisoformat(locked_until)
            if locked_until.tzinfo is None:
                locked_until = locked_until.replace(tzinfo=timezone.utc)
            if locked_until > datetime.now(timezone.utc):
                return True
    return False

async def record_failed_attempt(ip: str, email: str):
    identifier = f"{ip}:{email}"
    attempt = await db.login_attempts.find_one({"identifier": identifier}, {"_id": 0})
    if attempt:
        count = attempt.get("count", 0) + 1
        update = {"$set": {"count": count, "last_attempt": datetime.now(timezone.utc).isoformat()}}
        if count >= 5:
            update["$set"]["locked_until"] = (datetime.now(timezone.utc) + timedelta(minutes=15)).isoformat()
        await db.login_attempts.update_one({"identifier": identifier}, update)
    else:
        await db.login_attempts.insert_one({
            "identifier": identifier,
            "count": 1,
            "last_attempt": datetime.now(timezone.utc).isoformat()
        })

async def clear_failed_attempts(ip: str, email: str):
    identifier = f"{ip}:{email}"
    await db.login_attempts.delete_one({"identifier": identifier})

# ==================== AUTH ENDPOINTS ====================

def generate_referral_code(name: str) -> str:
    """Generate a unique referral code based on name and random string"""
    name_part = ''.join(c for c in name.upper() if c.isalpha())[:4]
    random_part = uuid.uuid4().hex[:6].upper()
    return f"{name_part}{random_part}"

@api_router.post("/auth/register")
async def register(user: FundraiserCreate, response: Response):
    email = user.email.lower()
    existing = await db.users.find_one({"email": email}, {"_id": 0})
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    user_id = f"user_{uuid.uuid4().hex[:12]}"
    hashed = hash_password(user.password)
    referral_code = generate_referral_code(user.name)
    
    # Check if referred by someone
    referred_by = None
    if user.referral_code:
        referrer = await db.users.find_one({"referral_code": user.referral_code.upper()}, {"_id": 0})
        if referrer:
            referred_by = referrer["user_id"]
    
    user_doc = {
        "user_id": user_id,
        "email": email,
        "password_hash": hashed,
        "name": user.name,
        "role": "fundraiser",
        "organization_name": user.organization_name,
        "cause_description": user.cause_description,
        "phone": user.phone,
        "is_approved": False,
        "total_earnings": 0.0,
        "referral_code": referral_code,
        "referred_by": referred_by,
        "referral_count": 0,
        "referral_earnings": 0.0,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    
    await db.users.insert_one(user_doc)
    
    # Update referrer's count if applicable
    if referred_by:
        await db.users.update_one(
            {"user_id": referred_by},
            {"$inc": {"referral_count": 1}}
        )
        # Record the referral
        await db.referrals.insert_one({
            "referral_id": f"ref_{uuid.uuid4().hex[:12]}",
            "referrer_id": referred_by,
            "referred_id": user_id,
            "status": "pending",  # pending until referred user is approved
            "created_at": datetime.now(timezone.utc).isoformat()
        })
    
    # Send welcome email
    asyncio.create_task(send_welcome_email(email, user.name))
    
    # Create tokens
    access_token = create_access_token(user_id, email)
    refresh_token = create_refresh_token(user_id)
    
    response.set_cookie(key="access_token", value=access_token, httponly=True, secure=False, samesite="lax", max_age=900, path="/")
    response.set_cookie(key="refresh_token", value=refresh_token, httponly=True, secure=False, samesite="lax", max_age=604800, path="/")
    
    user_doc.pop("password_hash", None)
    user_doc.pop("_id", None)
    return user_doc

@api_router.post("/auth/login")
async def login(user: UserLogin, request: Request, response: Response):
    email = user.email.lower()
    ip = request.client.host if request.client else "unknown"
    
    if await check_brute_force(ip, email):
        raise HTTPException(status_code=429, detail="Too many failed attempts. Please try again later.")
    
    db_user = await db.users.find_one({"email": email}, {"_id": 0})
    if not db_user:
        await record_failed_attempt(ip, email)
        raise HTTPException(status_code=401, detail="Invalid email or password")
    
    if not verify_password(user.password, db_user["password_hash"]):
        await record_failed_attempt(ip, email)
        raise HTTPException(status_code=401, detail="Invalid email or password")
    
    await clear_failed_attempts(ip, email)
    
    access_token = create_access_token(db_user["user_id"], email)
    refresh_token = create_refresh_token(db_user["user_id"])
    
    response.set_cookie(key="access_token", value=access_token, httponly=True, secure=False, samesite="lax", max_age=900, path="/")
    response.set_cookie(key="refresh_token", value=refresh_token, httponly=True, secure=False, samesite="lax", max_age=604800, path="/")
    
    db_user.pop("password_hash", None)
    return db_user

@api_router.post("/auth/logout")
async def logout(response: Response):
    response.delete_cookie(key="access_token", path="/")
    response.delete_cookie(key="refresh_token", path="/")
    return {"message": "Logged out successfully"}

@api_router.get("/auth/me")
async def get_me(request: Request):
    return await get_current_user(request)

@api_router.post("/auth/refresh")
async def refresh_token(request: Request, response: Response):
    token = request.cookies.get("refresh_token")
    if not token:
        raise HTTPException(status_code=401, detail="No refresh token")
    try:
        payload = jwt.decode(token, get_jwt_secret(), algorithms=[JWT_ALGORITHM])
        if payload.get("type") != "refresh":
            raise HTTPException(status_code=401, detail="Invalid token type")
        
        user = await db.users.find_one({"user_id": payload["sub"]}, {"_id": 0})
        if not user:
            raise HTTPException(status_code=401, detail="User not found")
        
        access_token = create_access_token(user["user_id"], user["email"])
        response.set_cookie(key="access_token", value=access_token, httponly=True, secure=False, samesite="lax", max_age=900, path="/")
        
        return {"message": "Token refreshed"}
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Refresh token expired")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid refresh token")

@api_router.post("/auth/forgot-password")
async def forgot_password(req: ForgotPasswordRequest):
    email = req.email.lower()
    user = await db.users.find_one({"email": email}, {"_id": 0})
    if not user:
        return {"message": "If your email is registered, you will receive a password reset link."}
    
    token = secrets.token_urlsafe(32)
    await db.password_reset_tokens.insert_one({
        "token": token,
        "user_id": user["user_id"],
        "expires_at": (datetime.now(timezone.utc) + timedelta(hours=1)).isoformat(),
        "used": False
    })
    
    logger.info(f"Password reset token for {email}: {token}")
    return {"message": "If your email is registered, you will receive a password reset link."}

@api_router.post("/auth/reset-password")
async def reset_password(req: ResetPasswordRequest):
    reset_doc = await db.password_reset_tokens.find_one({"token": req.token, "used": False}, {"_id": 0})
    if not reset_doc:
        raise HTTPException(status_code=400, detail="Invalid or expired reset token")
    
    expires_at = reset_doc["expires_at"]
    if isinstance(expires_at, str):
        expires_at = datetime.fromisoformat(expires_at)
    if expires_at.tzinfo is None:
        expires_at = expires_at.replace(tzinfo=timezone.utc)
    if expires_at < datetime.now(timezone.utc):
        raise HTTPException(status_code=400, detail="Reset token has expired")
    
    hashed = hash_password(req.new_password)
    await db.users.update_one({"user_id": reset_doc["user_id"]}, {"$set": {"password_hash": hashed}})
    await db.password_reset_tokens.update_one({"token": req.token}, {"$set": {"used": True}})
    
    return {"message": "Password reset successfully"}

# ==================== GOOGLE OAUTH SESSION ====================

@api_router.post("/auth/session")
async def create_session(request: Request, response: Response):
    body = await request.json()
    session_id = body.get("session_id")
    if not session_id:
        raise HTTPException(status_code=400, detail="session_id is required")
    
    # Call Emergent Auth to get session data
    async with httpx.AsyncClient() as client_http:
        try:
            resp = await client_http.get(
                "https://demobackend.emergentagent.com/auth/v1/env/oauth/session-data",
                headers={"X-Session-ID": session_id}
            )
            if resp.status_code != 200:
                raise HTTPException(status_code=401, detail="Invalid session")
            session_data = resp.json()
        except Exception as e:
            logger.error(f"Error validating session: {e}")
            raise HTTPException(status_code=401, detail="Could not validate session")
    
    email = session_data.get("email", "").lower()
    name = session_data.get("name", "")
    picture = session_data.get("picture", "")
    session_token = session_data.get("session_token")
    
    # Find or create user
    existing_user = await db.users.find_one({"email": email}, {"_id": 0})
    
    if existing_user:
        user_id = existing_user["user_id"]
        await db.users.update_one({"user_id": user_id}, {"$set": {
            "name": name,
            "picture": picture
        }})
        user_doc = existing_user
        user_doc["name"] = name
        user_doc["picture"] = picture
    else:
        user_id = f"user_{uuid.uuid4().hex[:12]}"
        user_doc = {
            "user_id": user_id,
            "email": email,
            "name": name,
            "picture": picture,
            "role": "fundraiser",
            "is_approved": False,
            "total_earnings": 0.0,
            "organization_name": "",
            "cause_description": "",
            "phone": "",
            "created_at": datetime.now(timezone.utc).isoformat()
        }
        await db.users.insert_one(user_doc)
        asyncio.create_task(send_welcome_email(email, name))
    
    # Store session
    await db.user_sessions.insert_one({
        "user_id": user_id,
        "session_token": session_token,
        "expires_at": (datetime.now(timezone.utc) + timedelta(days=7)).isoformat(),
        "created_at": datetime.now(timezone.utc).isoformat()
    })
    
    # Create JWT tokens
    access_token = create_access_token(user_id, email)
    refresh_token = create_refresh_token(user_id)
    
    response.set_cookie(key="access_token", value=access_token, httponly=True, secure=False, samesite="lax", max_age=900, path="/")
    response.set_cookie(key="refresh_token", value=refresh_token, httponly=True, secure=False, samesite="lax", max_age=604800, path="/")
    response.set_cookie(key="session_token", value=session_token, httponly=True, secure=False, samesite="lax", max_age=604800, path="/")
    
    user_doc.pop("password_hash", None)
    user_doc.pop("_id", None)
    return user_doc

# ==================== FUNDRAISER ENDPOINTS ====================

@api_router.get("/fundraisers", response_model=List[UserResponse])
async def get_all_fundraisers(request: Request):
    await get_admin_user(request)
    fundraisers = await db.users.find({"role": "fundraiser"}, {"_id": 0, "password_hash": 0}).to_list(1000)
    for f in fundraisers:
        if isinstance(f.get("created_at"), str):
            f["created_at"] = datetime.fromisoformat(f["created_at"])
    return fundraisers

@api_router.get("/fundraisers/pending")
async def get_pending_fundraisers(request: Request):
    await get_admin_user(request)
    fundraisers = await db.users.find({"role": "fundraiser", "is_approved": False}, {"_id": 0, "password_hash": 0}).to_list(1000)
    for f in fundraisers:
        if isinstance(f.get("created_at"), str):
            f["created_at"] = datetime.fromisoformat(f["created_at"])
    return fundraisers

@api_router.get("/fundraisers/{user_id}")
async def get_fundraiser(user_id: str, request: Request):
    current_user = await get_current_user(request)
    if current_user["role"] != "admin" and current_user["user_id"] != user_id:
        raise HTTPException(status_code=403, detail="Not authorized")
    
    fundraiser = await db.users.find_one({"user_id": user_id}, {"_id": 0, "password_hash": 0})
    if not fundraiser:
        raise HTTPException(status_code=404, detail="Fundraiser not found")
    return fundraiser

@api_router.put("/fundraisers/{user_id}")
async def update_fundraiser(user_id: str, update: FundraiserUpdate, request: Request):
    current_user = await get_current_user(request)
    is_admin = current_user["role"] == "admin"
    is_self = current_user["user_id"] == user_id
    
    if not is_admin and not is_self:
        raise HTTPException(status_code=403, detail="Not authorized")
    
    fundraiser = await db.users.find_one({"user_id": user_id}, {"_id": 0})
    if not fundraiser:
        raise HTTPException(status_code=404, detail="Fundraiser not found")
    
    update_data = {k: v for k, v in update.model_dump().items() if v is not None}
    
    # Only admin can change approval status
    if "is_approved" in update_data and not is_admin:
        del update_data["is_approved"]
    
    was_approved = fundraiser.get("is_approved", False)
    
    if update_data:
        await db.users.update_one({"user_id": user_id}, {"$set": update_data})
    
    # Handle approval - award referral bonus if this fundraiser was referred
    if "is_approved" in update_data and update_data["is_approved"] and not was_approved:
        # Send approval email
        asyncio.create_task(send_approval_email(
            fundraiser["email"],
            fundraiser["name"],
            True
        ))
        
        # Check if this user was referred and award bonus
        referred_by = fundraiser.get("referred_by")
        if referred_by:
            # Update referral status to active
            await db.referrals.update_one(
                {"referred_id": user_id, "referrer_id": referred_by},
                {"$set": {"status": "active", "activated_at": datetime.now(timezone.utc).isoformat()}}
            )
            
            # Award referral bonus to the referrer (e.g., $10)
            REFERRAL_BONUS = 10.0
            referrer = await db.users.find_one({"user_id": referred_by}, {"_id": 0})
            if referrer:
                # Create earning record for referrer
                earning_id = f"earn_{uuid.uuid4().hex[:12]}"
                await db.earnings.insert_one({
                    "earning_id": earning_id,
                    "fundraiser_id": referred_by,
                    "amount": REFERRAL_BONUS,
                    "description": f"Referral bonus for {fundraiser['name']}",
                    "source": "referral",
                    "referred_user_id": user_id,
                    "created_at": datetime.now(timezone.utc).isoformat()
                })
                
                # Update referrer's earnings
                new_total = referrer.get("total_earnings", 0) + REFERRAL_BONUS
                new_referral_earnings = referrer.get("referral_earnings", 0) + REFERRAL_BONUS
                await db.users.update_one(
                    {"user_id": referred_by},
                    {"$set": {"total_earnings": new_total, "referral_earnings": new_referral_earnings}}
                )
                logger.info(f"Awarded ${REFERRAL_BONUS} referral bonus to {referrer['name']}")
    
    # Send status update email if revoked
    elif "is_approved" in update_data and not update_data["is_approved"] and was_approved:
        asyncio.create_task(send_approval_email(
            fundraiser["email"],
            fundraiser["name"],
            False
        ))
    
    updated = await db.users.find_one({"user_id": user_id}, {"_id": 0, "password_hash": 0})
    return updated

@api_router.delete("/fundraisers/{user_id}")
async def delete_fundraiser(user_id: str, request: Request):
    await get_admin_user(request)
    result = await db.users.delete_one({"user_id": user_id, "role": "fundraiser"})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Fundraiser not found")
    await db.earnings.delete_many({"fundraiser_id": user_id})
    return {"message": "Fundraiser deleted successfully"}

# ==================== EARNINGS ENDPOINTS ====================

@api_router.post("/earnings")
async def create_earning(earning: EarningCreate, request: Request):
    await get_admin_user(request)
    
    fundraiser = await db.users.find_one({"user_id": earning.fundraiser_id}, {"_id": 0})
    if not fundraiser:
        raise HTTPException(status_code=404, detail="Fundraiser not found")
    
    earning_id = f"earn_{uuid.uuid4().hex[:12]}"
    earning_doc = {
        "earning_id": earning_id,
        "fundraiser_id": earning.fundraiser_id,
        "amount": earning.amount,
        "description": earning.description,
        "source": earning.source,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    
    await db.earnings.insert_one(earning_doc)
    
    # Update total earnings
    new_total = fundraiser.get("total_earnings", 0) + earning.amount
    await db.users.update_one({"user_id": earning.fundraiser_id}, {"$set": {"total_earnings": new_total}})
    
    earning_doc.pop("_id", None)
    return earning_doc

@api_router.get("/earnings/{user_id}")
async def get_earnings(user_id: str, request: Request):
    current_user = await get_current_user(request)
    if current_user["role"] != "admin" and current_user["user_id"] != user_id:
        raise HTTPException(status_code=403, detail="Not authorized")
    
    earnings = await db.earnings.find({"fundraiser_id": user_id}, {"_id": 0}).sort("created_at", -1).to_list(1000)
    for e in earnings:
        if isinstance(e.get("created_at"), str):
            e["created_at"] = datetime.fromisoformat(e["created_at"])
    return earnings

@api_router.get("/earnings")
async def get_all_earnings(request: Request):
    await get_admin_user(request)
    earnings = await db.earnings.find({}, {"_id": 0}).sort("created_at", -1).to_list(1000)
    for e in earnings:
        if isinstance(e.get("created_at"), str):
            e["created_at"] = datetime.fromisoformat(e["created_at"])
    return earnings

# ==================== REFERRAL ENDPOINTS ====================

@api_router.get("/referrals/{user_id}")
async def get_user_referrals(user_id: str, request: Request):
    """Get referrals made by a specific fundraiser"""
    current_user = await get_current_user(request)
    if current_user["role"] != "admin" and current_user["user_id"] != user_id:
        raise HTTPException(status_code=403, detail="Not authorized")
    
    referrals = await db.referrals.find({"referrer_id": user_id}, {"_id": 0}).sort("created_at", -1).to_list(100)
    
    # Enrich with referred user details
    for ref in referrals:
        referred_user = await db.users.find_one({"user_id": ref["referred_id"]}, {"_id": 0, "password_hash": 0})
        if referred_user:
            ref["referred_user"] = {
                "name": referred_user.get("name"),
                "organization_name": referred_user.get("organization_name"),
                "is_approved": referred_user.get("is_approved", False)
            }
        if isinstance(ref.get("created_at"), str):
            ref["created_at"] = datetime.fromisoformat(ref["created_at"])
    
    return referrals

@api_router.get("/referrals")
async def get_all_referrals(request: Request):
    """Get all referrals (admin only)"""
    await get_admin_user(request)
    referrals = await db.referrals.find({}, {"_id": 0}).sort("created_at", -1).to_list(1000)
    
    for ref in referrals:
        # Get referrer and referred user details
        referrer = await db.users.find_one({"user_id": ref["referrer_id"]}, {"_id": 0, "name": 1, "organization_name": 1})
        referred = await db.users.find_one({"user_id": ref["referred_id"]}, {"_id": 0, "name": 1, "organization_name": 1, "is_approved": 1})
        ref["referrer"] = referrer
        ref["referred_user"] = referred
        if isinstance(ref.get("created_at"), str):
            ref["created_at"] = datetime.fromisoformat(ref["created_at"])
    
    return referrals

@api_router.get("/referral-stats/{user_id}")
async def get_referral_stats(user_id: str, request: Request):
    """Get referral statistics for a fundraiser"""
    current_user = await get_current_user(request)
    if current_user["role"] != "admin" and current_user["user_id"] != user_id:
        raise HTTPException(status_code=403, detail="Not authorized")
    
    user = await db.users.find_one({"user_id": user_id}, {"_id": 0})
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    total_referrals = await db.referrals.count_documents({"referrer_id": user_id})
    active_referrals = await db.referrals.count_documents({"referrer_id": user_id, "status": "active"})
    pending_referrals = await db.referrals.count_documents({"referrer_id": user_id, "status": "pending"})
    
    return {
        "referral_code": user.get("referral_code", ""),
        "total_referrals": total_referrals,
        "active_referrals": active_referrals,
        "pending_referrals": pending_referrals,
        "referral_earnings": user.get("referral_earnings", 0)
    }

# ==================== STATS ENDPOINTS ====================

@api_router.get("/stats/admin")
async def get_admin_stats(request: Request):
    await get_admin_user(request)
    
    total_fundraisers = await db.users.count_documents({"role": "fundraiser"})
    pending_approvals = await db.users.count_documents({"role": "fundraiser", "is_approved": False})
    approved_fundraisers = await db.users.count_documents({"role": "fundraiser", "is_approved": True})
    
    # Total earnings
    pipeline = [
        {"$match": {"role": "fundraiser"}},
        {"$group": {"_id": None, "total": {"$sum": "$total_earnings"}}}
    ]
    result = await db.users.aggregate(pipeline).to_list(1)
    total_earnings = result[0]["total"] if result else 0
    
    # Referral stats
    total_referrals = await db.referrals.count_documents({})
    active_referrals = await db.referrals.count_documents({"status": "active"})
    
    return {
        "total_fundraisers": total_fundraisers,
        "pending_approvals": pending_approvals,
        "approved_fundraisers": approved_fundraisers,
        "total_earnings": total_earnings,
        "total_referrals": total_referrals,
        "active_referrals": active_referrals
    }

@api_router.get("/stats/fundraiser/{user_id}")
async def get_fundraiser_stats(user_id: str, request: Request):
    current_user = await get_current_user(request)
    if current_user["role"] != "admin" and current_user["user_id"] != user_id:
        raise HTTPException(status_code=403, detail="Not authorized")
    
    fundraiser = await db.users.find_one({"user_id": user_id}, {"_id": 0})
    if not fundraiser:
        raise HTTPException(status_code=404, detail="Fundraiser not found")
    
    earnings_count = await db.earnings.count_documents({"fundraiser_id": user_id})
    
    # Recent earnings (last 30 days)
    thirty_days_ago = (datetime.now(timezone.utc) - timedelta(days=30)).isoformat()
    recent_earnings = await db.earnings.find({
        "fundraiser_id": user_id,
        "created_at": {"$gte": thirty_days_ago}
    }, {"_id": 0}).to_list(1000)
    
    recent_total = sum(e.get("amount", 0) for e in recent_earnings)
    
    return {
        "total_earnings": fundraiser.get("total_earnings", 0),
        "earnings_count": earnings_count,
        "recent_earnings": recent_total,
        "is_approved": fundraiser.get("is_approved", False)
    }

# ==================== ROOT ENDPOINT ====================

@api_router.get("/")
async def root():
    return {"message": "Livegood Fundraiser Platform API"}

# Include the router
app.include_router(api_router)

# CORS Configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=[os.environ.get("FRONTEND_URL", "http://localhost:3000")],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ==================== STARTUP EVENTS ====================

@app.on_event("startup")
async def startup():
    # Create indexes
    await db.users.create_index("email", unique=True)
    await db.users.create_index("user_id", unique=True)
    await db.login_attempts.create_index("identifier")
    await db.password_reset_tokens.create_index("token")
    await db.earnings.create_index("fundraiser_id")
    await db.user_sessions.create_index("session_token")
    
    # Seed admin user
    admin_email = os.environ.get("ADMIN_EMAIL", "admin@example.com").lower()
    admin_password = os.environ.get("ADMIN_PASSWORD", "admin123")
    
    existing = await db.users.find_one({"email": admin_email}, {"_id": 0})
    if existing is None:
        user_id = f"user_{uuid.uuid4().hex[:12]}"
        hashed = hash_password(admin_password)
        await db.users.insert_one({
            "user_id": user_id,
            "email": admin_email,
            "password_hash": hashed,
            "name": "Admin",
            "role": "admin",
            "is_approved": True,
            "total_earnings": 0.0,
            "created_at": datetime.now(timezone.utc).isoformat()
        })
        logger.info(f"Admin user created: {admin_email}")
    elif not verify_password(admin_password, existing.get("password_hash", "")):
        await db.users.update_one(
            {"email": admin_email},
            {"$set": {"password_hash": hash_password(admin_password)}}
        )
        logger.info("Admin password updated")
    
    # Write test credentials
    Path("/app/memory").mkdir(exist_ok=True)
    with open("/app/memory/test_credentials.md", "w") as f:
        f.write("# Test Credentials\n\n")
        f.write("## Admin Account\n")
        f.write(f"- Email: {admin_email}\n")
        f.write(f"- Password: {admin_password}\n")
        f.write("- Role: admin\n\n")
        f.write("## Auth Endpoints\n")
        f.write("- POST /api/auth/register\n")
        f.write("- POST /api/auth/login\n")
        f.write("- POST /api/auth/logout\n")
        f.write("- GET /api/auth/me\n")
        f.write("- POST /api/auth/refresh\n")
        f.write("- POST /api/auth/session (Google OAuth)\n")
    
    logger.info("Database initialized")

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()

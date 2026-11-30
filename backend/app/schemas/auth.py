from pydantic import BaseModel, EmailStr, Field


class RegisterRequest(BaseModel):
    username: str
    email: EmailStr
    password: str 


class LoginRequest(BaseModel):
    """Isi username. Email yang terdaftar juga diterima di field yang sama."""

    username: str = Field(min_length=1)
    password: str


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"

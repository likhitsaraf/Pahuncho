from collections.abc import AsyncGenerator

from fastapi import HTTPException
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker, create_async_engine

from .config import settings


engine = (
    create_async_engine(settings.database_url, pool_pre_ping=True, pool_recycle=300)
    if settings.database_url
    else None
)

SessionLocal = (
    async_sessionmaker(engine, expire_on_commit=False, class_=AsyncSession)
    if engine
    else None
)


async def get_db() -> AsyncGenerator[AsyncSession, None]:
    if SessionLocal is None:
        raise HTTPException(status_code=503, detail="Database is not configured")
    async with SessionLocal() as session:
        yield session

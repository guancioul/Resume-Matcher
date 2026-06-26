"""Serve career-ops evaluation reports stored in jobs.report_content."""

from fastapi import APIRouter, HTTPException
from fastapi.responses import PlainTextResponse
from sqlalchemy import select, text

from app.database import db

router = APIRouter()


@router.get("/reports/job/{job_id}", response_class=PlainTextResponse)
async def get_report_by_job(job_id: str) -> str:
    """Return the evaluation report for a job by job_id."""
    async with db._session() as session:
        row = await session.execute(
            text("SELECT report_content FROM jobs WHERE job_id = :jid"),
            {"jid": job_id},
        )
        result = row.fetchone()
    if not result or not result[0]:
        raise HTTPException(status_code=404, detail="No report for this job")
    return result[0]

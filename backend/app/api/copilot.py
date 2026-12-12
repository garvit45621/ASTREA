from __future__ import annotations
from typing import Dict, Any, List
from fastapi import APIRouter, Request, HTTPException
from fastapi.responses import StreamingResponse

from ..models.schemas import CopilotChatRequest
from ..copilot.engine import stream_copilot_response

router = APIRouter(tags=["copilot"])

@router.post("/copilot/chat")
@router.post("/api/copilot/chat")
async def copilot_chat(request: CopilotChatRequest, req: Request):
    """
    Streaming SSE endpoint for Ask Astrea copilot.
    Uses Adaption AI (or Anthropic API / deterministic mission screening fallback if keys are not configured).
    """
    client_ip = req.client.host if req.client else "127.0.0.1"
    event_id = request.event_id or "cosmos-1408"

    msgs = [{"role": m.role, "content": m.content} for m in request.messages]

    return StreamingResponse(
        stream_copilot_response(
            messages=msgs,
            event_id=event_id,
            client_ip=client_ip
        ),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "Connection": "keep-alive",
            "X-Accel-Buffering": "no"
        }
    )

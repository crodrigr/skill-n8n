#!/usr/bin/env bash
set -euo pipefail
docker exec rag-ollama ollama pull qwen2.5:3b
docker exec rag-ollama ollama pull nomic-embed-text
docker exec rag-ollama ollama list

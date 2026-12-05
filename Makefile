DL ?= $(HOME)/Downloads
DAILY ?= $(firstword $(wildcard $(DL)/5e860c94*))
RAW ?= $(wildcard $(DL)/b1017ab6*) $(wildcard $(DL)/31e82cd9*)

.PHONY: setup lint test check prep api web

setup:
	uv sync
	cd web && npm install

lint:
	uv run ruff check src tests
	uv run ruff format --check src tests
	uv run mypy
	cd web && npm run lint && npx tsc -b

test:
	uv run pytest -q

check: lint test

# Exports to data/summary.json. Override paths: make prep DAILY=<dir> RAW="<dir> <dir>"
prep:
	uv run python -m bodyclock.prep --daily "$(DAILY)" $(foreach r,$(RAW),--raw "$(r)") --out data/summary.json

api:
	uv run uvicorn bodyclock.api:app --reload --port 8000 $(if $(wildcard .env),--env-file .env)

web:
	cd web && npm run dev

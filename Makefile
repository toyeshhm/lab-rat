DL ?= $(HOME)/Downloads
DAILY ?= $(firstword $(wildcard $(DL)/5e860c94*))

.PHONY: setup lint test check prep api web deploy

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
	cd web && node --test tests/*.test.ts

check: lint test

# Export -> data/results.json. Override: make prep DAILY=<export dir>
prep:
	uv run python -m labrat.prep --daily "$(DAILY)" --out data/results.json

api:
	uv run uvicorn labrat.api:app --reload --port 8000 $(if $(wildcard .env),--env-file .env)

web:
	cd web && npm run dev

# Static site + results.json on Vercel; the export, private.json and the key stay here
deploy:
	scripts/deploy.sh

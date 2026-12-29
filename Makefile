.PHONY: dev

WORTPOST_PORT ?= 8055

dev:
	PORT=$(WORTPOST_PORT) uv run --no-project --python 3.12 --with anki==26.11 --with zstandard --with genanki==0.13.1 python wortpost/server.py

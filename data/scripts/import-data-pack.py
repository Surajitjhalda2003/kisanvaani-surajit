#!/usr/bin/env python3
"""Copy the KisanVaani data pack into ./data and extract document text.

Usage:
    python3 scripts/import-data-pack.py <path-to>/kisanvaani-data-pack

Requires: pip install pypdf python-docx

Structured tables and feeds are copied unchanged. PDF and DOCX documents are
converted to plain text with `[page N]` markers so answers can cite page
numbers. Markdown documents are copied unchanged. A scanned PDF with no text
layer is reported and skipped (OCR is not bundled).
"""

import csv
import glob
import os
import re
import shutil
import sys

from docx import Document
from pypdf import PdfReader


def copy_tree(src_dir: str, dst_dir: str, pattern: str) -> list[str]:
    copied = []
    for src in sorted(glob.glob(os.path.join(src_dir, pattern), recursive=True)):
        if os.path.isdir(src):
            continue
        rel = os.path.relpath(src, src_dir)
        dst = os.path.join(dst_dir, rel)
        os.makedirs(os.path.dirname(dst), exist_ok=True)
        shutil.copyfile(src, dst)
        copied.append(rel)
    return copied


def pdf_to_text(path: str) -> str:
    reader = PdfReader(path)
    parts = []
    for number, page in enumerate(reader.pages, start=1):
        text = (page.extract_text() or "").strip()
        parts.append(f"[page {number}]\n{text}")
    return "\n\n".join(parts)


def docx_to_text(path: str) -> str:
    document = Document(path)
    paragraphs = [p.text.strip() for p in document.paragraphs if p.text.strip()]
    return "[page 1]\n" + "\n".join(paragraphs)


def convert_documents(knowledge_src: str, knowledge_dst: str) -> None:
    for src in sorted(glob.glob(os.path.join(knowledge_src, "**", "*"), recursive=True)):
        if os.path.isdir(src):
            continue
        rel = os.path.relpath(src, knowledge_src)
        stem, ext = os.path.splitext(rel)
        ext = ext.lower()
        if ext in (".md", ".csv"):
            dst = os.path.join(knowledge_dst, rel)
            os.makedirs(os.path.dirname(dst), exist_ok=True)
            shutil.copyfile(src, dst)
            continue
        if ext == ".pdf":
            text = pdf_to_text(src)
            if not re.sub(r"\[page \d+\]", "", text).strip():
                print(f"SKIPPED (no text layer, needs OCR): {rel}")
                continue
        elif ext == ".docx":
            text = docx_to_text(src)
        else:
            print(f"SKIPPED (unsupported format): {rel}")
            continue
        dst = os.path.join(knowledge_dst, stem + ".txt")
        os.makedirs(os.path.dirname(dst), exist_ok=True)
        with open(dst, "w", encoding="utf-8") as handle:
            handle.write(text + "\n")
        print(f"converted: {rel} -> {os.path.relpath(dst, knowledge_dst)}")


def main() -> None:
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    pack = os.path.abspath(sys.argv[1])
    project = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
    data = os.path.join(project, "data")

    for folder in ("structured", "feeds", "knowledge", "eval"):
        target = os.path.join(data, folder)
        if os.path.isdir(target):
            shutil.rmtree(target)

    structured = copy_tree(os.path.join(pack, "structured"), os.path.join(data, "structured"), "*.csv")
    feeds = copy_tree(os.path.join(pack, "feeds"), os.path.join(data, "feeds"), "**/*.json")
    eval_files = copy_tree(os.path.join(pack, "eval"), os.path.join(data, "eval"), "*.csv")
    print(f"structured tables: {len(structured)}")
    print(f"feeds: {len(feeds)}")
    print(f"eval files: {len(eval_files)}")

    convert_documents(os.path.join(pack, "knowledge"), os.path.join(data, "knowledge"))
    shutil.copyfile(
        os.path.join(pack, "knowledge", "manifest.csv"),
        os.path.join(data, "knowledge", "manifest.csv"),
    )

    with open(os.path.join(data, "structured", "farmers.csv"), encoding="utf-8") as handle:
        print(f"farmers rows: {sum(1 for _ in csv.DictReader(handle))}")


if __name__ == "__main__":
    main()

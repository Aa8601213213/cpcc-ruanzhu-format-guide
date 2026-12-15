#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
CPCC (中国版权保护中心) 软著鉴别材料 Word (.docx) 本地合规自检工具
用法:
    pip install python-docx
    python check_cpcc_docx.py --code 源程序60页.docx --manual 操作说明书30页.docx --name "智汇校园图书借阅管理系统" --ver "V1.0"
"""
import argparse
import re
import sys
from docx import Document


def check_source_code_docx(path: str, expected_name: str, expected_ver: str) -> list:
    issues = []
    doc = Document(path)
    total_lines = len(doc.paragraphs)
    empty_lines = [i + 1 for i, p in enumerate(doc.paragraphs) if not p.text.strip()]
    overlong_lines = [i + 1 for i, p in enumerate(doc.paragraphs) if sum(2 if ord(c) > 127 else 1 for c in p.text) > 78]
    header_text = doc.sections[0].header.paragraphs[0].text if doc.sections[0].header.paragraphs else ""

    print(f"[源程序核验] 总段落行数: {total_lines} | 空行数: {len(empty_lines)} | 页眉: {header_text!r}")
    if total_lines < 2950 or total_lines > 3050:
        issues.append(f"源程序行数异常 ({total_lines} 行)：满 60 页标准应为 60 页 × 50 行 = 3,000 行")
    if empty_lines:
        issues.append(f"发现 {len(empty_lines)} 处空行（示例行号: {empty_lines[:8]}），版权中心严禁空行凑页")
    if overlong_lines:
        issues.append(f"发现 {len(overlong_lines)} 行超宽代码可能在导出 PDF 时自动折行导致页数溢出为 61+ 页")
    if expected_name and expected_name not in header_text:
        issues.append(f"源程序页眉未包含完整软件全称 {expected_name!r}")
    if expected_ver and expected_ver not in header_text:
        issues.append(f"源程序页眉未包含版本号 {expected_ver!r}")
    return issues


def check_manual_docx(path: str, expected_name: str, expected_ver: str) -> list:
    issues = []
    doc = Document(path)
    img_count = len(doc.inline_shapes)
    tbl_count = len(doc.tables)
    header_text = doc.sections[0].header.paragraphs[0].text if doc.sections[0].header.paragraphs else ""
    empty_paras = sum(1 for p in doc.paragraphs if not p.text.strip() and not p._p.xpath(".//w:drawing"))

    print(f"[说明书核验] 内嵌截图数: {img_count} | 表格数: {tbl_count} | 空段落: {empty_paras} | 页眉: {header_text!r}")
    if img_count < 8:
        issues.append(f"说明书内嵌界面图仅 {img_count} 张（建议 >= 10 张且界面标题栏须含申报软件全称）")
    if expected_name and expected_name not in header_text:
        issues.append(f"说明书页眉未包含完整软件全称 {expected_name!r}")
    if expected_ver and expected_ver not in header_text:
        issues.append(f"说明书页眉未包含版本号 {expected_ver!r}")
    return issues


def main():
    ap = argparse.ArgumentParser(description="中国版权保护中心(CPCC)软著60页源码+30页说明书Word合规自检脚本")
    ap.add_argument("--code", help="60页源程序 Word (.docx) 路径")
    ap.add_argument("--manual", help="30页操作说明书 Word (.docx) 路径")
    ap.add_argument("--name", default="", help="网报填写的软件全称")
    ap.add_argument("--ver", default="V1.0", help="网报填写的版本号")
    args = ap.parse_args()

    if not args.code and not args.manual:
        ap.print_help()
        sys.exit(0)

    all_issues = []
    if args.code:
        all_issues.extend(check_source_code_docx(args.code, args.name, args.ver))
    if args.manual:
        all_issues.extend(check_manual_docx(args.manual, args.name, args.ver))

    if all_issues:
        print("\n[!] 检出以下补正高危风险项:")
        for idx, msg in enumerate(all_issues, 1):
            print(f"  {idx}. {msg}")
        sys.exit(1)
    print("\n[PASS] 基础结构自检全部通过！导出 PDF 前请在 Word/WPS 确认总页数与页码连续性。")


if __name__ == "__main__":
    main()

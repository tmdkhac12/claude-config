"""Trích chữ 1 cuốn sách PDF thành các phần vừa 1 lần Read, để đọc tuần tự và đọc tiếp được.

    python prepare.py <file.pdf> [--name "Tên sách"] [--root <thư mục chứa ghi chú>]
    python prepare.py <thư mục sách> --chapters "00:5-11,01:12-34,02:34-60"

Lệnh 1 chạy lại trên sách đã có thì chỉ in trạng thái, không ghi đè gì.
Lệnh 2 cắt lại chữ theo chương (mã:trang PDF đầu-cuối) thành text/ch-*.txt, mỗi agent đọc 1 chương.
"""
import argparse
import re
import shutil
import subprocess
import sys
import unicodedata
import xml.etree.ElementTree as ET
from pathlib import Path

# Tiếng Việt tốn khoảng 2-2,5 ký tự/token, nên 40k ký tự vẫn dưới trần 25k token của 1 lần Read.
PART_CHARS = 40_000
# Trang ít chữ hơn mức này thường là ảnh, sơ đồ hoặc trang scan.
THIN_PAGE_CHARS = 60


def slugify(text):
    text = text.replace("đ", "d").replace("Đ", "D")
    text = unicodedata.normalize("NFKD", text).encode("ascii", "ignore").decode()
    return re.sub(r"[^a-z0-9]+", "-", text.lower()).strip("-")[:60].strip("-") or "sach"


def find_file(path):
    """Tên tiếng Việt có thể lưu dấu dạng tổ hợp (NFD) hoặc dựng sẵn (NFC), nhìn giống nhau nhưng khác byte."""
    if path.is_file() or not path.parent.is_dir():
        return path
    want = unicodedata.normalize("NFC", path.name)
    return next((p for p in path.parent.iterdir() if unicodedata.normalize("NFC", p.name) == want), path)


def run(tool, *args):
    result = subprocess.run([str(tool), *map(str, args)], capture_output=True)
    if result.returncode != 0:
        sys.exit(f"LỖI {Path(tool).stem}: {result.stderr.decode('utf-8', 'replace').strip()}")
    return result.stdout.decode("utf-8", "replace")


def read_outline(pdftohtml, pdf):
    """Bookmark của PDF, mỗi dòng: thụt lề theo cấp, tên mục, trang PDF."""
    xml = run(pdftohtml, "-xml", "-i", "-stdout", "-f", 1, "-l", 1, pdf)
    found = re.search(r"<outline>.*</outline>", xml, re.S)
    if not found:
        return []
    try:
        root = ET.fromstring(found.group(0))
    except ET.ParseError:
        return []
    lines = []

    def walk(node, depth):
        for child in node:
            if child.tag == "item":
                title = " ".join("".join(child.itertext()).split())
                lines.append(f"{'  ' * depth}- {title} (trang PDF {child.get('page', '?')})")
            elif child.tag == "outline":
                walk(child, depth + 1)

    walk(root, 0)
    return lines


def split_parts(numbered_pages):
    parts, current, size = [], [], 0
    for number, text in numbered_pages:
        block = f"=== TRANG PDF {number} ===\n{text.strip()}\n"
        if current and size + len(block) > PART_CHARS:
            parts.append(current)
            current, size = [], 0
        current.append((number, block))
        size += len(block)
    if current:
        parts.append(current)
    return parts


def ranges(numbers):
    out = []
    for n in numbers:
        if out and out[-1][1] == n - 1:
            out[-1][1] = n
        else:
            out.append([n, n])
    return ", ".join(str(a) if a == b else f"{a}-{b}" for a, b in out)


def cut_chapters(book, spec):
    text_dir = book / "text"
    joined = "\n".join(p.read_text(encoding="utf-8") for p in sorted(text_dir.glob("part-*.txt")))
    if not joined:
        sys.exit(f"LỖI: {book} chưa có text/part-*.txt, chạy lệnh trích PDF trước")
    chunks = re.split(r"^=== TRANG PDF (\d+) ===$", joined, flags=re.M)
    pages = {int(n): t for n, t in zip(chunks[1::2], chunks[2::2])}

    chapters = {}
    for item in spec.split(","):
        found = re.fullmatch(r"\s*(\d+):(\d+)-(\d+)\s*", item)
        if not found:
            sys.exit(f"LỖI: '{item}' sai dạng, cần mã:đầu-cuối, ví dụ 01:12-34")
        code, first, last = found[1].zfill(2), int(found[2]), int(found[3])
        if code in chapters:
            sys.exit(f"LỖI: mã {code} bị trùng")
        if not 1 <= first <= last <= len(pages):
            sys.exit(f"LỖI: chương {code} có trang {first}-{last}, sách có trang 1-{len(pages)}")
        chapters[code] = (first, last)

    for old in text_dir.glob("ch-*.txt"):
        old.unlink()
    for code, (first, last) in chapters.items():
        print(f"Chương {code} (trang PDF {first}-{last}):")
        for i, part in enumerate(split_parts((n, pages[n]) for n in range(first, last + 1)), 1):
            path = text_dir / f"ch-{code}_{i}_p{part[0][0]:04d}-{part[-1][0]:04d}.txt"
            path.write_text("\n".join(b for _, b in part), encoding="utf-8")
            print(f"  {path}")
    covered = {n for first, last in chapters.values() for n in range(first, last + 1)}
    print(f"Trang không thuộc chương nào: {ranges(sorted(set(pages) - covered)) or 'không có'}")


def main():
    sys.stdout.reconfigure(encoding="utf-8")
    sys.stderr.reconfigure(encoding="utf-8")
    parser = argparse.ArgumentParser()
    parser.add_argument("pdf", type=Path, help="file PDF, hoặc thư mục sách khi dùng --chapters")
    parser.add_argument("--name", help="tên sách, dùng đặt tên thư mục (mặc định: tên file)")
    parser.add_argument("--root", type=Path, default=Path.home() / "Documents" / "book-notes")
    parser.add_argument("--chapters", help='bản đồ chương, ví dụ "00:5-11,01:12-34"')
    args = parser.parse_args()

    if args.chapters:
        return cut_chapters(args.pdf, args.chapters)

    args.pdf = find_file(args.pdf)
    if not args.pdf.is_file():
        sys.exit(f"LỖI: không thấy file {args.pdf}")
    book = args.root / slugify(args.name or args.pdf.stem)
    text_dir, summary = book / "text", book / "source.md"

    if summary.exists():
        print("SÁCH ĐÃ CÓ, giữ nguyên ghi chú cũ.\n")
    else:
        # Git Bash có pdftotext của Xpdf đứng trước trong PATH; pdftoppm thì chỉ Poppler có.
        anchor = shutil.which("pdftoppm")
        if not anchor:
            sys.exit("LỖI: chưa có Poppler. Cài: winget install oschwartz10612.Poppler")
        tool = lambda name: Path(anchor).with_name(name + Path(anchor).suffix)

        info = run(tool("pdfinfo"), "-enc", "UTF-8", args.pdf)
        if re.search(r"^Encrypted:.*copy:no", info, re.M):
            # Tôn trọng cờ của file: không trích chữ, chỉ xem trang bằng Read.
            total = re.search(r"^Pages:\s+(\d+)", info, re.M)[1]
            book.mkdir(parents=True, exist_ok=True)
            shutil.copyfile(args.pdf, book / "source.pdf")
            summary.write_text(
                f"# Nguồn: {args.name or args.pdf.stem}\n\n- Số trang PDF: {total}\n"
                "- CHỈ XEM: file cấm sao chép chữ nên không có text/. Đọc source.pdf bằng Read với tham số pages.\n",
                encoding="utf-8",
            )
            print(f"Thư mục: {book}\n\n{summary.read_text(encoding='utf-8')}")
            return

        pages = run(tool("pdftotext"), "-enc", "UTF-8", args.pdf, "-").split("\f")
        if pages and not pages[-1].strip():
            pages.pop()
        outline = read_outline(tool("pdftohtml"), args.pdf)
        thin = [i for i, p in enumerate(pages, 1) if len(p.strip()) < THIN_PAGE_CHARS]
        parts = split_parts(enumerate(pages, 1))

        text_dir.mkdir(parents=True, exist_ok=True)
        for i, part in enumerate(parts, 1):
            name = f"part-{i:03d}_p{part[0][0]:04d}-{part[-1][0]:04d}.txt"
            (text_dir / name).write_text("\n".join(b for _, b in part), encoding="utf-8")
        shutil.copyfile(args.pdf, book / "source.pdf")
        # Ghi cuối cùng: file này có mặt nghĩa là lần trích đã trọn vẹn.
        summary.write_text(
            f"# Nguồn: {args.name or args.pdf.stem}\n\n"
            f"- Số trang PDF: {len(pages)}\n"
            f"- Số phần cần đọc: {len(parts)}\n"
            f"- Tổng ký tự: {sum(map(len, pages))}\n"
            f"- Trang gần như không có chữ ({len(thin)}): {ranges(thin) or 'không có'}\n\n"
            "## Bookmark trong PDF\n\n"
            + ("\n".join(outline) or "Không có, phải lấy từ trang mục lục.") + "\n",
            encoding="utf-8",
        )

    print(f"Thư mục: {book}")
    print(f"notes.md: {'CÓ, đọc file này trước' if (book / 'notes.md').exists() else 'chưa có'}\n")
    print(summary.read_text(encoding="utf-8"))
    print("Các phần:")
    for path in sorted(text_dir.glob("part-*.txt")):
        print(f"  {path.name}")


if __name__ == "__main__":
    main()

"""Ghi lại APK: thêm classes.dex; mục không nén (resources.arsc...) căn lề 4 byte như zipalign.
Dùng: python3 zipalign.py <in.apk> <classes.dex> <out.apk>"""
import sys
import zipfile

src, dex, out = sys.argv[1:4]
with zipfile.ZipFile(src) as zin, zipfile.ZipFile(out, 'w') as zout:
    items = [(i.filename, i.compress_type, zin.read(i.filename)) for i in zin.infolist()]
    items.insert(1, ('classes.dex', zipfile.ZIP_DEFLATED, open(dex, 'rb').read()))
    for name, ctype, data in items:
        zi = zipfile.ZipInfo(name, (1980, 1, 1, 0, 0, 0))
        zi.external_attr = 0o644 << 16
        if name == 'resources.arsc' or ctype == zipfile.ZIP_STORED:
            zi.compress_type = zipfile.ZIP_STORED
            # local header 30 byte + tên + extra: đệm extra để dữ liệu bắt đầu ở bội số của 4
            off = zout.fp.tell() + 30 + len(name.encode())
            zi.extra = b'\0' * ((4 - off % 4) % 4)
        else:
            zi.compress_type = zipfile.ZIP_DEFLATED
        zout.writestr(zi, data)

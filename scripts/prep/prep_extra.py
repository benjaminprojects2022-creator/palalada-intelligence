"""Builds the extra datasets for the Inventory, Operations and Marketing pages from the outlet files.
Usage: python3 scripts/prep/prep_extra.py <uploads dir> <out dir>
Personal names (guests, staff) are never written out: only counts, amounts and categories."""
import csv, json, re, sys, collections, glob, os
from datetime import datetime
import openpyxl, pandas as pd

U, O = sys.argv[1], sys.argv[2]
f = lambda p: glob.glob(os.path.join(U, p))[0]
MONTHS = ['2026-08', '2026-09', '2026-10', '2026-11']
dump = lambda n, o: json.dump(o, open(os.path.join(O, n), 'w'), ensure_ascii=False, separators=(',', ':'))

# ---- supplier invoices (Kredit Supplier sheet export) ----
lines = open(f('*KREDIT_SUPPLIER*')).read().split('\n')
sheets, cur = {}, None
for l in lines:
    m = re.match(r'## Sheet name: (.*)', l)
    if m: cur = m.group(1); sheets[cur] = []; continue
    if cur: sheets[cur].append(l)
def num(x):
    try: return float(str(x).replace('Rp', '').replace(',', '').strip())
    except ValueError: return None
def dt(x):
    for fm in ('%d-%b-%Y', '%d.%m.%y', '%d-%b-%y', '%d/%m/%Y'):
        try: return datetime.strptime(x.strip(), fm)
        except ValueError: pass
NAMES = {'FRESHCA': 'Freshca Veggie', 'JAYA P': 'Jaya Perkasa', 'UD AZKIA': 'UD. Azkia', 'ARTHA SARI': 'Artha Sari', 'COCOPIO': 'Cocopio',
         'DELTA': 'Delta Satria Dewata', 'AGUNG JAYA': 'UD. Agung Jaya', 'PRIMA PANGAN': 'Prima Pangan', 'ADI DEWATA': 'Adi Dewata',
         'SUMERTA COCONUT': 'Sumerta Coconut', 'BBI': 'Bintang Bali Indah', 'BALI COCO ART': 'Bali Coconut Art', 'SARI LAUT': 'Sari Laut',
         'SUKSES JF': 'Sukses Jaya Fresh', 'WINGS': 'Wings', 'JAVANEGRA': 'Javanegra'}
CAT = {'Freshca Veggie': 'Vegetables & fruit', 'Jaya Perkasa': 'Vegetables & groceries', 'UD. Azkia': 'Seafood', 'Artha Sari': 'Groceries & non-food',
       'Cocopio': 'Beef', 'Delta Satria Dewata': 'Mineral water', 'UD. Agung Jaya': 'Chicken', 'Prima Pangan': 'Chicken & beef', 'Adi Dewata': 'Drinking water',
       'Sumerta Coconut': 'Coconut', 'Bintang Bali Indah': 'Beer', 'Bali Coconut Art': 'Coconut', 'Sari Laut': 'Seafood', 'Sukses Jaya Fresh': 'Coconut',
       'Wings': 'Groceries', 'Javanegra': 'Coffee (consignment)'}
sup = collections.defaultdict(lambda: collections.defaultdict(lambda: [0.0, 0]))
for s, ls in sheets.items():
    if s in ('SUMMARY', 'PTC', 'FIONA') or s not in NAMES: continue
    rows, h = list(csv.reader(ls)), None
    for r in rows:
        if h is None and any(c.strip().startswith('Tanggal') for c in r):
            h = [c.strip() for c in r]
            ia = next(j for j, c in enumerate(h) if c.startswith('Nominal') or c == 'Total')
            idt = next(j for j, c in enumerate(h) if c.startswith('Tanggal'))
            continue
        if h is None or len(r) <= ia: continue
        d, a = dt(r[idt]), num(r[ia])
        if d and a:
            m = d.strftime('%Y-%m')
            if m in MONTHS: sup[NAMES[s]][m][0] += a; sup[NAMES[s]][m][1] += 1
suppliers = [{'supplier': n, 'category': CAT[n], 'month': m, 'amount': round(v[0]), 'invoices': v[1]} for n, ms in sup.items() for m, v in ms.items()]
dump('suppliers.json', sorted(suppliers, key=lambda r: (r['month'], -r['amount'])))

# ---- petty cash by type: Sept–Oct from the 2026 petty-cash book, November from the monthly report ----
RULES = [('Top-up', r'top ?up'), ('Marketing & events', r'instagram|\bads\b|iklan|bazar|halloween|endorse'),
         ('Menu trials', r'test food|trial'), ('Cashier reimbursements', r'reimburse ptc kasir|reimburse kasir'),
         ('Canang & ceremonies', r'canang|dupa|banten'), ('Group events', r'big grp|big group|ht untuk'),
         ('Delivery & fuel', r'bbm|parkir|ongkir|grab|gosend|maxim|pos indo|kirim|j&t'),
         ('Beverage', r'bintang|arak|ice cube|monin|lychee can|sirup|syrup'),
         ('Printing', r'\bprint\b|printing|placemat|kipas menu|linen menu'),
         ('Office & first aid', r'atk|map files|obat|apotek|p3k|stationary|hvs|materai|capt(ain)? order|notes|balpoint|tinta|kertas'),
         ('Repairs & maintenance', r'servis|service|kunci|vernis|plitur|\blas\b|perbaikan'),
         ('Equipment & tools', r'fork|glass|jug|mangkuk|mangkok|thong|cetakan|box abu|kabel|selang|japit|tusuk|topi|grill|torch|papan tulis|holder|runner|printer|pisau'),
         ('Cleaning', r'rinso|soda api|grease|microfiber|sampah|\blap\b|sabun'),
         ('Packaging & plastic', r'plastik|kresek|lunch ?box|straw|cover gelas|\bcup|handglove|wrap|pipping|thermal|tisu|napkin|\bbox|sterofoam|shopping bag')]
def pcat(k):
    for c, p in RULES:
        if re.search(p, k.lower()): return c
    return 'Food'
def tally(rows):
    pc = collections.defaultdict(lambda: [0.0, 0])
    for d, desc, amt in rows:
        c = pcat(desc)
        if c == 'Top-up' or not amt: continue
        pc[c][0] += amt; pc[c][1] += 1
    return pc
book = openpyxl.load_workbook(f('*PETTY_CASH_PURCHASING_PALALADA_BALI_2026*'), data_only=True)
rows = {'2026-09': [], '2026-10': [], '2026-11': []}
for sheet, m in (('SEP 26', '2026-09'), ('OKT 26', '2026-10')):
    for r in book[sheet].iter_rows(min_row=6, values_only=True):
        if hasattr(r[0], 'month') and isinstance(r[1], str) and r[0].strftime('%Y-%m') == m: rows[m].append((r[0], r[1], r[2]))
for r in openpyxl.load_workbook(f('*PETTY_CASH*NOVEMBER*'), data_only=True).active.iter_rows(min_row=5, values_only=True):
    if hasattr(r[0], 'day') and isinstance(r[1], str): rows['2026-11'].append((r[0], r[1], r[2] or r[3] or 0))
official = {p['month']: p['petty_cash'] for p in json.load(open(os.path.join(O, 'purchasing.json')))}
out = []
for m, rs in rows.items():
    pc = tally(rs)
    out.append({'month': m, 'total': official.get(m), 'detail_total': round(sum(v[0] for v in pc.values())), 'buys': sum(v[1] for v in pc.values()),
                'categories': sorted([{'category': c, 'amount': round(v[0]), 'buys': v[1]} for c, v in pc.items()], key=lambda x: -x['amount']),
                'marketing': [{'what': re.split(r' - | / ', re.sub(r'\s+', ' ', d).strip())[-1], 'amount': a} for _, d, a in rs if pcat(d) == 'Marketing & events' and a]})
dump('petty_cash.json', out)

# ---- consignment and own retail by month ----
cons = []
def parse_cons(path, sheet_month):
    wb = openpyxl.load_workbook(path, data_only=True)
    for ws in wb:
        month = sheet_month.get(ws.title)
        if not month: continue
        vendor, hdr = None, None
        for raw in ws.iter_rows(values_only=True):
            r = [v for v in raw if v is not None and v != '']
            if not r: continue
            if len(r) == 1 and isinstance(r[0], str):
                v = r[0].strip().upper()
                vendor = {'JAVANEGRA COFFEE': 'Javanegra', 'JAVANEGRA': 'Javanegra', 'KERUPUK': 'Kerupuk & keripik', 'KERUPUK/KERIPIK': 'Kerupuk & keripik',
                          "GREG'S BANANA CAKE": "Greg's Banana Cake", 'SABABAY WINERY': 'Sababay Winery', 'BALI HONEY': 'Bali Honey', 'POCHERI': 'Pocheri'}.get(v, v.title())
                continue
            if raw[0] == 'Judul Produk': hdr = list(raw); continue
            if hdr and isinstance(raw[0], str):
                units, sales = raw[hdr.index('Unit terjual')], raw[hdr.index('Penjualan Kotor')]
                price = raw[hdr.index('Harga')] if 'Harga' in hdr else None
                if isinstance(price, (int, float)) and price > 0:
                    # some sheets leave out the Vendor cell, shifting the numbers: find units × price = sales instead
                    vals = list(raw[hdr.index('Harga') + 1:])
                    for j in range(len(vals) - 1):
                        u, g = vals[j], vals[j + 1]
                        if isinstance(u, (int, float)) and isinstance(g, (int, float)) and u > 0 and abs(u * price - g) < 1:
                            units, sales = u, g; break
                if isinstance(units, (int, float)) and units > 0:
                    cons.append({'month': month, 'vendor': vendor, 'item': raw[0].title(), 'units': units, 'sales': sales})

parse_cons(f('*Sales_Consignment_september*'), {'Sheet1': '2026-09'})
parse_cons(f('*SALES_REPORT_CONSIGMENT_ALL*'), {'OCT': '2026-10', 'NOV': '2026-11'})
dump('consignment.json', cons)

# ---- reservations: counts and guests only ----
res = []
wb = openpyxl.load_workbook(f('0ea573e8*Reservasi*'), data_only=True)
for ws in wb:
    month = {'OCTOBER': '2026-10', 'NOVEMBER': '2026-11'}.get(ws.title)
    if not month: continue
    kind = None
    for r in ws.iter_rows(values_only=True):
        r = [v for v in r if v is not None and v != '']
        if not r: continue
        if isinstance(r[0], str) and 'BIG GROUP' in r[0].upper(): kind = 'group'; continue
        if isinstance(r[0], str) and r[0].upper().startswith('DAFTAR RESERVASI'): kind = 'table'; continue
        if kind and isinstance(r[0], int):
            pax = next((v for v in r[2:] if isinstance(v, int) and v < 500), None) if kind == 'table' else next((v for v in r[1:] if isinstance(v, int)), None)
            room = next((str(v) for v in r if isinstance(v, str) and re.search(r'VIP|Indoor|Outdoor', v, re.I)), '')
            res.append({'month': month, 'kind': kind, 'pax': pax or 0, 'vip': 'VIP' in room.upper()})
dump('reservations.json', res)

# ---- discount codes by month (joined to transaction dates) ----
t = pd.read_excel(f('c7efad60*'), header=1)
t['m'] = pd.to_datetime(t['Tanggal Transaksi'], format='%m/%d/%Y %I:%M %p').dt.strftime('%Y-%m')
when = dict(zip(t['Nomor Pesanan'], t['m']))
dc = pd.read_excel(f('1a265696*'), header=1)
dc['month'] = dc['Nomor Pesanan'].map(when)
dc = dc[dc.month.isin(MONTHS)]
codes = dc.groupby(['month', 'Kode Diskon']).agg(bills=('Nomor Pesanan', 'count'), discount=('Diskon', 'sum'), net=('Penjualan Bersih', 'sum')).reset_index()
dump('discount_codes.json', [{'month': r.month, 'code': r['Kode Diskon'], 'bills': int(r.bills), 'discount': round(float(r.discount)), 'net': round(float(r.net))} for _, r in codes.iterrows()])

# ---- stock counts: SKUs listed and in stock per form, Oct and Nov ----
def items(ws):
    out = {}
    for r in ws.iter_rows(values_only=True):
        codes = [c for c in r if isinstance(c, str) and '-' in c and c.split('-')[0] in ('RAW', 'MJ', 'MP', 'BINTANG', 'DRINK', 'PL', 'NEW')]
        if codes:
            i = list(r).index(codes[0])
            q = next((c for c in r[i + 2:i + 5] if isinstance(c, (int, float))), None)
            out[codes[0] + '|' + str(r[i + 1] if i + 1 < len(r) else '')] = q
    return out
so = []
for name, pat in [('Raw kitchen', '3af7ac27*'), ('MP-MJ kitchen', '3925d456*'), ('Raw bar', '76c0265c*'), ('Bar food & drink', 'ea45ece4*')]:
    wb = openpyxl.load_workbook(f(pat), data_only=True)
    o, n = items(wb['OCTOBER']), items(wb['NOVEMBER'])
    for m, d in (('2026-10', o), ('2026-11', n)):
        so.append({'month': m, 'form': name, 'listed': len(d), 'in_stock': sum(1 for v in d.values() if v not in (None, 0)),
                   'same_as_prior': (sum(1 for k in n if k in o and n[k] == o[k] and n[k] not in (None, 0)) if m == '2026-11' else None)})
dump('stock_counts.json', so)
print('ok', len(suppliers), len(cons), len(res), len(codes), so)

# ---- payments by bank / method, from the iSeller transaction export (refunds are negative) ----
LABEL = {'BCA CC': ('BCA', 'Card'), 'BNI CC': ('BNI', 'Card'), 'BRI CC': ('BRI', 'Card'), 'MANDIRI CC': ('Mandiri', 'Card'),
         'BCA TRX': ('BCA', 'Bank transfer'), 'Tunai': ('Cash', 'Cash'), 'iSeller Pay - iSeller Pay QRIS': ('QRIS', 'QRIS'),
         'VOUCHER 100K': ('Voucher', 'Voucher & other'), 'VOUCHER 50K': ('Voucher', 'Voucher & other'), 'MKT': ('Marketing', 'Voucher & other')}
t['month'] = t['m']
pb = []
for (m, meth), g in t[t.month.isin(MONTHS)].groupby(['month', 'Metode Pembayaran']):
    bank, kind = LABEL.get(meth, (meth, 'Voucher & other'))
    pb.append({'month': m, 'method': meth, 'bank': bank, 'kind': kind, 'value': round(float(g['Total Transaksi'].sum())), 'bills': int((g['Jenis'] == 'Penjualan').sum())})
dump('payments_by_bank.json', pb)

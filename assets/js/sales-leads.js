// Column keys are also used by the workspace API and the admin detail view.
const columns = {
  priority:'우선순위', brand:'기업·브랜드', role:'행사 역할', event:'행사명',
  start:'시작일', end:'종료일', venue:'장소·부스', contact:'접점 후보',
  idea:'제안 아이디어', status:'접촉 상태', evidence:'행사·참여 근거',
  website:'공식 사이트', consent:'요청·동의 확인 기록'
};
const compact = value => String(value ?? '').normalize('NFKC').replace(/[\s·ㆍ/]/g,'');
const headers = new Map(Object.entries(columns).map(([key,label]) => [compact(label),key]));

function webUrl(value) {
  try {
    const url = new URL(value);
    if (['https:','http:'].includes(url.protocol)) return url.href;
  } catch {}
  return '';
}

function readCell(cell, key, date1904, xlsx) {
  if (!cell) return '';
  const value = String(cell.w ?? cell.v ?? '').trim();
  if (key === 'evidence' || key === 'website') {
    // Excel can store the same link as a cell relationship or as a HYPERLINK formula.
    const formula = /^\s*(?:_xlfn\.)?HYPERLINK\s*\(\s*"((?:[^"]|"")*)"(?:\s*[,;]\s*"((?:[^"]|"")*)")?\s*\)\s*$/i.exec(cell.f || '');
    const url = webUrl(cell.l?.Target || formula?.[1]?.replace(/""/g,'"') || value);
    const label = formula?.[2]?.replace(/""/g,'"') || value || columns[key];
    return url ? {url,label} : value;
  }
  if ((key === 'start' || key === 'end') && typeof cell.v === 'number') {
    const d = xlsx.SSF.parse_date_code(cell.v,{date1904});
    if (d) return [d.y,String(d.m).padStart(2,'0'),String(d.d).padStart(2,'0')].join('-');
  }
  if ((key === 'start' || key === 'end') && value) {
    const date = /^(\d{4})\s*[-./년]\s*(\d{1,2})\s*[-./월]\s*(\d{1,2})[.일]?$/.exec(value);
    if (date) return [date[1],date[2].padStart(2,'0'),date[3].padStart(2,'0')].join('-');
  }
  return value;
}

export async function readSalesWorkbook(file) {
  if (!/\.xlsx$/i.test(file.name)) throw Error('엑셀 통합 문서(.xlsx)를 선택해 주세요.');
  await import('../vendor/sheetjs-0.20.3.min.js');
  const xlsx = window.XLSX;
  let book;
  try {
    const bytes = new Uint8Array(await file.arrayBuffer());
    if (bytes[0] !== 0x50 || bytes[1] !== 0x4b) throw Error();
    book = xlsx.read(bytes,{type:'array',cellHTML:false,sheetStubs:true});
  } catch { throw Error('엑셀 파일을 읽을 수 없습니다. 암호가 없는 .xlsx 파일인지 확인해 주세요.'); }

  const result = [];
  let matched = false;
  for (const name of book.SheetNames) {
    const sheet = book.Sheets[name];
    // Walk populated cells so formatting on empty rows never inflates the scan range.
    const rows = new Map();
    for (const [address,cell] of Object.entries(sheet)) {
      if (!/^[A-Z]+[1-9]\d*$/.test(address) || (cell.v == null && !cell.f && !cell.l)) continue;
      const {r,c} = xlsx.utils.decode_cell(address);
      if (!rows.has(r)) rows.set(r,new Map());
      rows.get(r).set(c,cell);
    }
    let mapping;
    for (const [r,cells] of [...rows].sort((a,b)=>a[0]-b[0])) {
      if (!mapping) {
        const pairs = [...cells].map(([c,cell]) => [c,headers.get(compact(cell.v))]).filter(([,k])=>k);
        if (pairs.some(([,k])=>k==='brand') && pairs.some(([,k])=>k==='event')) {
          mapping = pairs;
          matched = true;
        }
        continue;
      }
      const lead = Object.fromEntries(mapping.map(([c,key])=>[key,readCell(cells.get(c),key,!!book.Workbook?.WBProps?.date1904,xlsx)]));
      if (Object.values(lead).every(v=>v==='')) continue;
      if (!lead.brand || !lead.event) throw Error(name+' 시트 '+(r+1)+'행의 기업·브랜드와 행사명을 확인해 주세요.');
      result.push(lead);
    }
  }
  if (!matched) throw Error('기업·브랜드와 행사명 열이 있는 시트를 찾지 못했습니다.');
  if (!result.length) throw Error('가져올 영업 후보가 없습니다.');
  return result;
}

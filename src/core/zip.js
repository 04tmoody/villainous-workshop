// A portable ZIP archive using STORE. Artwork and PNG exports are already compressed.
// CRC-32 validation and central-directory bounds checks catch corrupt imports.
const UTF8=new TextEncoder(),DECODER=new TextDecoder();
const crcTable=Uint32Array.from({length:256},(_,n)=>{for(let k=0;k<8;k++)n=n&1?0xedb88320^(n>>>1):n>>>1;return n>>>0});
function crc32(bytes){let c=0xffffffff;for(const x of bytes)c=crcTable[(c^x)&255]^(c>>>8);return (c^0xffffffff)>>>0}
function headerBytes(n){const data=new Uint8Array(n),v=new DataView(data.buffer);return {data,u16:(p,x)=>v.setUint16(p,x,true),u32:(p,x)=>v.setUint32(p,x,true)}}
function writeZip(entries){if(entries.length>65535)throw new Error('Too many files.');const parts=[],directory=[];let offset=0,dirSize=0;
 for(const [name,data] of entries){const n=UTF8.encode(name),crc=crc32(data),h=headerBytes(30);h.u32(0,0x04034b50);h.u16(4,20);h.u16(6,0x800);h.u16(8,0);h.u16(12,33);h.u32(14,crc);h.u32(18,data.length);h.u32(22,data.length);h.u16(26,n.length);parts.push(h.data,n,data);
  const d=headerBytes(46);d.u32(0,0x02014b50);d.u16(4,20);d.u16(6,20);d.u16(8,0x800);d.u16(10,0);d.u16(14,33);d.u32(16,crc);d.u32(20,data.length);d.u32(24,data.length);d.u16(28,n.length);d.u32(42,offset);directory.push(d.data,n);dirSize+=46+n.length;offset+=30+n.length+data.length;if(offset>0xffffffff)throw new Error('Project archive exceeds 4 GB.')}
 const e=headerBytes(22);e.u32(0,0x06054b50);e.u16(8,entries.length);e.u16(10,entries.length);e.u32(12,dirSize);e.u32(16,offset);return new Blob([...parts,...directory,e.data],{type:'application/zip'})}
async function readZip(blob){if(blob.size>512*1024*1024)throw new Error('Project file exceeds the 512 MB import limit.');const a=new Uint8Array(await blob.arrayBuffer()),v=new DataView(a.buffer);let end=-1;
 for(let i=a.length-22;i>=Math.max(0,a.length-65557);i--)if(v.getUint32(i,true)===0x06054b50&&i+22+v.getUint16(i+20,true)===a.length){end=i;break}
 if(end<0)throw new Error('Invalid project ZIP.');const count=v.getUint16(end+10,true),size=v.getUint32(end+12,true),start=v.getUint32(end+16,true);if(start+size>end||count>10000)throw new Error('Invalid archive directory.');
 const files=new Map();let p=start,total=0;
 for(let i=0;i<count;i++){if(p+46>end||v.getUint32(p,true)!==0x02014b50)throw new Error('Invalid archive entry.');const method=v.getUint16(p+10,true),crc=v.getUint32(p+16,true),compressed=v.getUint32(p+20,true),raw=v.getUint32(p+24,true),len=v.getUint16(p+28,true),extra=v.getUint16(p+30,true),comment=v.getUint16(p+32,true),at=v.getUint32(p+42,true);if(p+46+len+extra+comment>end||at+30>start||v.getUint32(at,true)!==0x04034b50)throw new Error('Invalid archive offsets.');const name=DECODER.decode(a.subarray(p+46,p+46+len)),pos=at+30+v.getUint16(at+26,true)+v.getUint16(at+28,true);if(pos+compressed>start||files.has(name))throw new Error('Invalid or duplicate file.');total+=raw;if(total>512*1024*1024)throw new Error('Archive is too large.');
  let bytes=a.slice(pos,pos+compressed);if(method===8&&typeof DecompressionStream==='function'){const reader=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader(),decoded=new Uint8Array(raw);let size=0;try{for(;;){const {value,done}=await reader.read();if(done)break;if(size+value.length>raw)throw new Error('Unexpected expanded archive size.');decoded.set(value,size);size+=value.length}}finally{await reader.cancel().catch(()=>{})}if(size!==raw)throw new Error('Incorrect expanded archive size.');bytes=decoded}else if(method!==0)throw new Error('Unsupported ZIP compression. Re-save using the workshop.');
  if(bytes.length!==raw||crc32(bytes)!==crc)throw new Error('Archive checksum failed.');files.set(name,bytes);p+=46+len+extra+comment;
 }
 return files}

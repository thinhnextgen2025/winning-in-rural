/* Mã hoá trang Performance cho web: node tools/perf-encrypt.js <perf.html>  →  perf.bin
   Chỉ cần khoá công khai perf.pub. Người xem giải mã bằng perf.key sau khi đăng nhập. Không commit file HTML chưa mã hoá. */
const fs=require('fs'),path=require('path'),c=require('crypto'),z=require('zlib');
const root=path.join(__dirname,'..');
const pub=c.createPublicKey({key:Buffer.from(fs.readFileSync(path.join(root,'perf.pub'),'utf8').trim(),'base64'),format:'der',type:'spki'});
const gz=z.gzipSync(fs.readFileSync(process.argv[2]),{level:9});
const k=c.randomBytes(32),iv=c.randomBytes(12);
const w=c.publicEncrypt({key:pub,padding:c.constants.RSA_PKCS1_OAEP_PADDING,oaepHash:'sha256'},k);
const e=c.createCipheriv('aes-256-gcm',k,iv);
const out=Buffer.concat([Buffer.from([w.length>>8,w.length&255]),w,iv,e.update(gz),e.final(),e.getAuthTag()]);
fs.writeFileSync(path.join(root,'perf.bin'),out);console.log('perf.bin',out.length);

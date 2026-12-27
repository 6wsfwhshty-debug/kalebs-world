// Gives the Windows program its own icon and name. node res.mjs in.exe out.exe icon.ico 1.3.0
import fs from 'fs'; import { NtExecutable, NtExecutableResource, Resource, Data } from 'resedit';
const [i, o, ic, v] = process.argv.slice(2), exe = NtExecutable.from(fs.readFileSync(i), { ignoreCert: true }), res = NtExecutableResource.from(exe), G = Resource.IconGroupEntry.fromEntries(res.entries)[0];
Resource.IconGroupEntry.replaceIconsForResource(res.entries, G.id, G.lang, Data.IconFile.from(fs.readFileSync(ic)).icons.map(q => q.data));
const V = Resource.VersionInfo.fromEntries(res.entries)[0], n = v.split('.').map(Number), L = V.getAllLanguagesForStringValues()[0]; V.setFileVersion(...n, 0); V.setProductVersion(...n, 0);
V.setStringValues(L, { FileDescription: "Kaleb's World", ProductName: "Kaleb's World", CompanyName: "Kaleb's World", OriginalFilename: 'Kalebs World.exe', InternalName: 'Kalebs World', LegalCopyright: '' }); V.outputToResourceEntries(res.entries); res.outputResource(exe); fs.writeFileSync(o, Buffer.from(exe.generate()));

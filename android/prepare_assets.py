"""Stage the same dojo app for an isolated, offline Android WebView."""
from pathlib import Path
import shutil
import sys
import os

root = Path(__file__).resolve().parent.parent
build = Path(sys.argv[1]).resolve()
assets = build / "generated/dojo-assets"
res = build / "generated/dojo-res/drawable"
assets.mkdir(parents=True, exist_ok=True)
res.mkdir(parents=True, exist_ok=True)
for name in ("progress.js", "icon-192.png", "icon-512.png", "manifest.json"):
    shutil.copy2(root / name, assets / name)
shutil.copy2(root / "icon-192.png", res / "dojo_icon.png")
shutil.copy2(root / "android/native.js", assets / "native.js")
pdf = Path(os.environ["DOJO_JSPDF_FILE"])
shutil.copy2(pdf, assets / "jspdf.umd.min.js")
s = (root / "index.html").read_text()
def replace_once(old, new):
    global s
    assert s.count(old) == 1, f"Unexpected source change: {old[:70]}"
    s = s.replace(old, new)
replace_once('<script src="install.js" defer></script>', '<script src="native.js"></script>')
replace_once('<script src="https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js"></script>', '<script src="jspdf.umd.min.js"></script>')
replace_once('<link href="https://fonts.googleapis.com/css2?family=Archivo:wght@400;600;800&display=swap" rel="stylesheet">', '')
replace_once('<link rel="manifest" href="manifest.json">', '<meta http-equiv="Content-Security-Policy" content="default-src \'none\'; script-src \'self\' \'unsafe-inline\'; style-src \'self\' \'unsafe-inline\'; img-src \'self\' data: blob:; connect-src \'self\'; object-src \'none\'; base-uri \'none\'; form-action \'none\'">')
replace_once('if(r)r.d.save(r.name);', 'if(r)dojoNativeExport(r.name,"application/pdf",r.d.output("datauristring").split(",")[1]);')
replace_once("  var file=new File([r.d.output('blob')],r.name,{type:'application/pdf'});", '  dojoNativeExport(r.name,"application/pdf",r.d.output("datauristring").split(",")[1]);return;\n  var file=new File([r.d.output(\'blob\')],r.name,{type:\'application/pdf\'});')
replace_once("  if(kind==='share'){", "  if(kind==='share'||kind==='file'){dojoNativeExport(name,'application/json',txt);return;}\n  if(kind==='share'){")
replace_once('Share backup</button>', 'Save backup</button>')
s = s.replace('Send bill</button>', 'Save bill to share</button>')
(assets / 'index.html').write_text(s)
print("Android assets staged. Website source is unchanged.")

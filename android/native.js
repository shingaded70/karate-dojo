/* Only included in the bundled Android version. */
window.dojoNativeExport = function(name, type, content) {
  if (!window.DojoAndroid || !window.DojoAndroid.postMessage) {
    alert('Update Android System WebView to enable file export. You can still copy your backup.');
    return;
  }
  window.DojoAndroid.postMessage(JSON.stringify({name,type,content}));
};
window.dojoExportComplete = function() {
  S.settings.lastBackup = ymd(new Date()); save(); bkMsg('Backup saved. Keep it in a secure location.');
};

window.dojoNativeShare = function(name, content) {
  if (!window.DojoAndroid || !window.DojoAndroid.postMessage) {
    alert('Update Android System WebView to enable PDF sharing, or save the PDF and attach it manually.');
    return;
  }
  window.DojoAndroid.postMessage(JSON.stringify({name,type:'application/pdf',content,action:'share'}));
};

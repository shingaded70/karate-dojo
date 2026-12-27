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

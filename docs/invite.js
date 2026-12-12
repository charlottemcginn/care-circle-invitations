// The URL fragment stays on the device. Only a fingerprint is used to fetch the encrypted file.
(async function openInvitation() {
  const keyText = new URLSearchParams(location.hash.slice(1)).get("invite");
  const title = document.getElementById("title");
  const message = document.getElementById("message");
  const retry = document.getElementById("retry");
  retry.onclick = () => location.reload();
  window.addEventListener("hashchange", () => location.reload());
  if (keyText === null) return;
  function invalid() {
    title.textContent = "This invitation didn’t open";
    message.textContent = "Try the complete link from Telltale, or ask for a new invitation.";
  }
  if (!/^[A-Za-z0-9_-]{43}$/.test(keyText)) return invalid();
  title.textContent = "Opening your circle…";
  message.textContent = "Your sample care directory is loading.";
  try {
    const raw = Uint8Array.from(atob(keyText.replace(/-/g,"+").replace(/_/g,"/")+"="), c=>c.charCodeAt(0));
    const hash = new Uint8Array(await crypto.subtle.digest("SHA-256",raw));
    const id = Array.from(hash, n=>n.toString(16).padStart(2,"0")).join("");
    const response = await fetch("./invitations/"+id+".bin",{cache:"no-store",referrerPolicy:"no-referrer"});
    if (response.status===404) return invalid();
    if (!response.ok) throw Error("Unable to load invitation");
    const bytes = new Uint8Array(await response.arrayBuffer());
    const key = await crypto.subtle.importKey("raw",raw,"AES-GCM",false,["decrypt"]);
    const page = await crypto.subtle.decrypt({name:"AES-GCM",iv:bytes.slice(0,12)},key,bytes.slice(12));
    const html = new TextDecoder().decode(page);
    // The private app is rendered only after authenticated decryption succeeds.
    document.open();
    document.write(html.replace("<head>",'<head><meta name="referrer" content="no-referrer"><meta name="robots" content="noindex,nofollow"><script>window.circleInviteId="'+id+'";</script>'));
    document.close();
  } catch (err) {
    if(err.name==="OperationError") return invalid();
    title.textContent = "We couldn’t open your circle";
    message.textContent = "Check your connection and try this link again in Safari or Chrome.";
    retry.hidden = false;
  }
})();

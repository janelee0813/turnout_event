(() => {
  const {userAgent, userAgentData, maxTouchPoints} = navigator;
  const mobile = /Android|iPhone|iPad|iPod|Windows Phone|BlackBerry|BB10|Opera Mini|Opera Mobi|Silk/i.test(userAgent)
    || userAgentData?.mobile || userAgentData?.platform === 'Android';
  const iPadDesktopMode = /Macintosh/.test(userAgent) && maxTouchPoints > 1;
  if (mobile || iPadDesktopMode) document.documentElement.setAttribute('data-touch-layout', '');

  document.addEventListener('contextmenu', event => {
    const element = event.target;
    if (element instanceof Element && !element.closest('input,textarea,select,[contenteditable]:not([contenteditable="false"]),[data-field-ticket]')) {
      event.preventDefault();
    }
  });
})();

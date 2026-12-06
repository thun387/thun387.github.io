/* ITECOM site widgets: chat assistant, back-to-top, sticky header state, scroll reveal.
 *
 * ── Connecting a real chatbot API ─────────────────────────────────────────────
 * Define this BEFORE support-chat.js loads (e.g. in an inline <script> in <head>):
 *
 *   window.ITECOM_CHAT = {
 *     endpoint: 'https://your-api.example.com/chat',   // POST, JSON
 *     headers: { 'Authorization': 'Bearer …' },         // optional
 *     // optional: shape the request body (default: { messages, page })
 *     buildBody: (messages) => ({ messages }),
 *     // optional: read the reply text from the response JSON (default: data.reply || data.message || data.text)
 *     parseReply: (data) => data.reply,
 *   };
 *
 * `messages` is [{ role: 'user' | 'assistant', content: string }, …].
 * Without an endpoint the panel answers with local sample replies (demo mode).
 * Never put a secret API key in front-end code; proxy it through your server.
 * ──────────────────────────────────────────────────────────────────────────────
 */
(() => {
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const prefix = document.querySelector('link[href$="assets/site.css"]')?.getAttribute('href').replace('assets/site.css', '') || '';

  /* ---------- Sticky header shadow + back-to-top (no scroll handlers) ---------- */
  const header = document.querySelector('[data-site-header]');
  const topButton = document.querySelector('[data-back-top]');
  if ('IntersectionObserver' in window) {
    const sentinel = document.createElement('div');
    sentinel.setAttribute('aria-hidden', 'true');
    sentinel.style.cssText = 'position:absolute;top:0;left:0;width:1px;height:640px;pointer-events:none';
    document.body.prepend(sentinel);
    const topbar = document.querySelector('.topbar');
    new IntersectionObserver(([entry]) => header?.classList.toggle('is-stuck', !entry.isIntersecting)).observe(topbar || sentinel);
    new IntersectionObserver(([entry]) => { if (topButton) topButton.hidden = entry.isIntersecting; }).observe(sentinel);
  }
  topButton?.addEventListener('click', event => {
    event.preventDefault();
    window.scrollTo({ top: 0, behavior: reduceMotion.matches ? 'auto' : 'smooth' });
    document.getElementById('top')?.focus({ preventScroll: true });
  });

  /* ---------- Scroll reveal: only for content below the first viewport ---------- */
  if ('IntersectionObserver' in window && !reduceMotion.matches) {
    const selector = '.field-card,.about-media,.about-text,.news-item,.project-feature,.service-card,.news-card,.project-card,.values-grid article,.process-items li,.contact-card,.project-gallery figure,.cta-band-inner,.value-card';
    const pending = [...document.querySelectorAll(selector)].filter(el => el.getBoundingClientRect().top > innerHeight);
    const observer = new IntersectionObserver(entries => entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add('is-visible');
      observer.unobserve(entry.target);
      entry.target.addEventListener('transitionend', () => { entry.target.classList.remove('reveal', 'is-visible'); entry.target.style.transitionDelay = ''; }, { once: true });
    }), { rootMargin: '0px 0px -8% 0px' });
    pending.forEach(el => {
      const index = [...el.parentElement.children].indexOf(el);
      el.style.transitionDelay = `${Math.min(index, 4) * 70}ms`;
      el.classList.add('reveal');
      observer.observe(el);
    });
  }

  /* ---------- Chat assistant ---------- */
  const panel = document.getElementById('support-chat');
  const opener = document.querySelector('[data-chat-open]');
  if (!panel || !opener) return;
  const log = panel.querySelector('[data-chat-log]');
  const scroller = panel.querySelector('[data-chat-scroll]');
  const options = panel.querySelector('[data-chat-options]');
  const form = panel.querySelector('[data-chat-form]');
  const input = form.elements.message;
  const sendButton = form.querySelector('button[type=submit]');
  const config = window.ITECOM_CHAT || {};
  const STORE = 'itecom-chat-v2';
  const WELCOME = { role: 'assistant', content: 'Chào bạn, tôi là ITEBOT, trợ lý ảo của ITECOM. Bạn muốn hỏi về thiết bị, dịch vụ kỹ thuật hay cần báo giá?' };
  let history = [];
  try { history = JSON.parse(sessionStorage.getItem(STORE)) || []; } catch { history = []; }
  let busy = false;

  const link = (href, label) => ({ href: prefix + href, label });
  const LINKS = {
    products: link('san-pham.html', 'Xem danh mục thiết bị'),
    services: link('dich-vu.html', 'Xem các dịch vụ'),
    contact: link('lien-he.html', 'Gửi yêu cầu báo giá'),
    scada: link('dich-vu.html#scada', 'Giải pháp SCADA / IoT'),
    maintenance: link('dich-vu.html#bao-tri', 'Dịch vụ bảo trì'),
    projects: link('du-an.html', 'Công trình tiêu biểu'),
    lamella: link('san-pham/thiet-bi-lang-cao-tai-lamella.html', 'Thiết bị lắng Lamella'),
    filter: link('san-pham/thiet-bi-loc-trong-luc-tu-dong.html', 'Thiết bị lọc trọng lực'),
  };
  const normalize = text => text.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd');

  // Demo answers built only from published company information.
  function demoReply(text) {
    const q = normalize(text);
    const has = (...words) => words.some(word => q.includes(word));
    if (has('gia', 'bao gia', 'chi phi', 'bao nhieu tien'))
      return { content: 'Giá thiết bị phụ thuộc công suất và chất lượng nguồn nước, nên chúng tôi sẽ báo giá riêng. Bạn gửi yêu cầu qua form hoặc gọi 0877 232 989.', links: [LINKS.contact] };
    if (has('lamella', 'lang'))
      return { content: 'Thiết bị lắng cao tải Lamella của ITECOM có công suất thiết kế 50 - 3.000 m³/ngày đêm, vật liệu thép SS400 phủ Epoxy hoặc Inox 304, tấm lắng nhựa PP/PVC, góc nghiêng 60°.', links: [LINKS.lamella, LINKS.contact] };
    if (has('loc', 'trong luc', 'cat', 'soi'))
      return { content: 'ITECOM cung cấp thiết bị lọc trọng lực tự động (đơn chiếc hoặc theo cụm, vật liệu thép, inox, composite) cùng cát, sỏi lọc và vật tư cho bể lọc.', links: [LINKS.filter, LINKS.products] };
    if (has('scada', 'iot', 'tu dong', 'giam sat', 'dieu khien', 'datalogger'))
      return { content: 'ITECOM lắp đặt tủ điện điều khiển và hệ thống SCADA/IoT để thu thập dữ liệu thiết bị, theo dõi áp lực, lưu lượng mạng lưới và lập báo cáo vận hành.', links: [LINKS.scada] };
    if (has('bao tri', 'bao duong', 'sua chua', 'bien tan', 'may bom', 'hong'))
      return { content: 'ITECOM bảo dưỡng hệ thống điện, sửa chữa biến tần, máy bơm và bảo dưỡng cụm lắng lọc tại nhà máy, khu công nghiệp (đã triển khai tại các KCN Bắc Ninh).', links: [LINKS.maintenance, LINKS.contact] };
    if (has('nuoc thai'))
      return { content: 'Với nước thải, ITECOM khảo sát nhu cầu xử lý, tư vấn phương án công nghệ, thi công lắp đặt và hướng dẫn vận hành.', links: [link('dich-vu.html#nuoc-thai', 'Xử lý nước thải'), LINKS.contact] };
    if (has('nuoc cap', 'nuoc sach', 'thiet bi', 'san pham', 'be chua'))
      return { content: 'ITECOM có thiết bị lắng Lamella, lọc trọng lực tự động, bể chứa thép phủ thủy tinh, tháp trung hòa và vật tư ngành nước. Bạn đang cần loại nào?', links: [LINKS.products] };
    if (has('cong trinh', 'du an', 'kinh nghiem'))
      return { content: 'Một số công trình tiêu biểu: hệ thống xử lý nước cho Công ty TNHH Nước sạch Ngọc Tuấn - Nagaoka và dịch vụ bảo dưỡng thiết bị tại các khu công nghiệp Bắc Ninh.', links: [LINKS.projects] };
    if (has('lien he', 'dia chi', 'so dien thoai', 'hotline', 'ky su', 'email', 'goi'))
      return { content: 'Hotline: 0877 232 989 / 0896 112 234 · Email: Sales@itecomcorp.vn · Địa chỉ: NV5.28, KĐT chức năng Tây Mỗ, 272 Hữu Hưng, phường Tây Mỗ, Hà Nội.', links: [LINKS.contact] };
    if (has('xin chao', 'chao', 'hello', 'hi'))
      return { content: 'Chào bạn. Bạn cứ hỏi về thiết bị, dịch vụ hoặc công trình của ITECOM.' };
    return { content: 'Câu này cần được tư vấn trực tiếp. Bạn gọi 0877 232 989 hoặc gửi yêu cầu, chúng tôi sẽ liên hệ lại.', links: [LINKS.contact] };
  }

  async function apiReply(messages) {
    const body = config.buildBody ? config.buildBody(messages) : { messages, page: location.pathname };
    const response = await fetch(config.endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json', ...(config.headers || {}) }, body: JSON.stringify(body) });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const data = await response.json();
    const reply = config.parseReply ? config.parseReply(data) : (data.reply || data.message || data.text);
    if (!reply) throw new Error('Empty reply');
    return typeof reply === 'string' ? { content: reply, links: data.links } : reply;
  }

  function render(message) {
    const bubble = document.createElement('div');
    bubble.className = `chat-msg ${message.role === 'user' ? 'user' : 'bot'}`;
    message.content.split('\n').forEach((line, index) => { if (index) bubble.append(document.createElement('br')); bubble.append(line); });
    if (message.links?.length) {
      const row = document.createElement('div');
      message.links.forEach(item => {
        if (!/^(https?:|\.{0,2}\/|[\w-]+\.html|#)/.test(item.href)) return;
        const anchor = document.createElement('a');
        anchor.href = item.href; anchor.textContent = item.label;
        row.append(anchor);
      });
      bubble.append(row);
    }
    log.append(bubble);
  }
  const scrollDown = () => scroller.scrollTo({ top: scroller.scrollHeight, behavior: reduceMotion.matches ? 'auto' : 'smooth' });
  const save = () => { try { sessionStorage.setItem(STORE, JSON.stringify(history.slice(-40))); } catch {} };

  function renderAll() {
    log.replaceChildren();
    render(WELCOME);
    history.forEach(render);
    options.hidden = history.length > 0;
  }

  async function send(text) {
    text = text.trim();
    if (!text || busy) return;
    busy = true; sendButton.disabled = true; options.hidden = true;
    const userMessage = { role: 'user', content: text.slice(0, 800) };
    history.push(userMessage); render(userMessage); save();
    input.value = ''; autosize();
    const typing = document.createElement('div');
    typing.className = 'chat-msg bot chat-typing';
    typing.setAttribute('aria-label', 'ITEBOT đang trả lời');
    typing.innerHTML = '<i></i><i></i><i></i>';
    log.append(typing); scrollDown();
    let reply;
    try {
      const plain = history.map(({ role, content }) => ({ role, content }));
      reply = config.endpoint ? await apiReply(plain) : await new Promise(resolve => setTimeout(() => resolve(demoReply(text)), 450 + Math.random() * 400));
    } catch {
      reply = { content: 'ITEBOT đang mất kết nối. Bạn thử lại sau hoặc gọi 0877 232 989.', links: [LINKS.contact] };
    }
    typing.remove();
    const botMessage = { role: 'assistant', content: String(reply.content), links: reply.links };
    history.push(botMessage); render(botMessage); save(); scrollDown();
    busy = false; sendButton.disabled = false;
  }

  function autosize() { input.style.height = 'auto'; input.style.height = `${Math.min(input.scrollHeight, 120)}px`; }

  function open() {
    panel.hidden = false;
    opener.setAttribute('aria-expanded', 'true');
    opener.setAttribute('aria-label', 'Đóng trợ lý ITEBOT');
    scroller.scrollTop = scroller.scrollHeight;
    input.focus({ preventScroll: true });
  }
  function close(returnFocus = true) {
    panel.hidden = true;
    opener.setAttribute('aria-expanded', 'false');
    opener.setAttribute('aria-label', 'Mở trợ lý ITEBOT');
    if (returnFocus) opener.focus();
  }

  renderAll();
  opener.hidden = false;
  opener.addEventListener('click', () => (panel.hidden ? open() : close()));
  panel.querySelector('[data-chat-close]').addEventListener('click', () => close());
  panel.addEventListener('keydown', event => { if (event.key === 'Escape') { event.stopPropagation(); close(); } });
  options.addEventListener('click', event => { const button = event.target.closest('button'); if (button) send(button.textContent); });
  form.addEventListener('submit', event => { event.preventDefault(); send(input.value); });
  input.addEventListener('input', autosize);
  input.addEventListener('keydown', event => { if (event.key === 'Enter' && !event.shiftKey && !event.isComposing) { event.preventDefault(); send(input.value); } });
  // Public hooks for later integration (e.g. open the assistant from a button).
  window.itecomChat = { open, close, send, reset() { history = []; save(); renderAll(); } };
})();

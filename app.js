const factors = {
  sumber_daya: 'Sumber daya',
  kepemimpinan: 'Kepemimpinan',
  lingkungan_kerja: 'Lingkungan kerja',
  nilai_organisasi: 'Nilai organisasi',
  stabilitas: 'Stabilitas',
  kinerja: 'Kinerja',
};
const form = document.querySelector('#score-form');
const feedback = document.querySelector('#feedback');
const result = document.querySelector('#result');
const button = form.querySelector('button');
const fields = document.querySelector('#factors');
for (const [name, title] of Object.entries(factors)) {
  const row = document.createElement('div');
  const label = document.createElement('label');
  const select = document.createElement('select');
  label.htmlFor = name;
  label.textContent = title;
  select.id = select.name = name;
  select.required = true;
  select.add(new Option('Pilih skor', ''));
  for (let score = 1; score <= 5; score++) select.add(new Option(score, score));
  row.append(label, select);
  fields.append(row);
}
form.addEventListener('input', () => {
  result.hidden = true;
  feedback.textContent = '';
});
form.addEventListener('submit', async (event) => {
  event.preventDefault();
  result.hidden = true;
  const endpoint = window.NEXA_PREDICT_URL.trim();
  feedback.dataset.error = 'false';
  if (!endpoint) {
    feedback.dataset.error = 'true';
    feedback.textContent = 'Alamat layanan penilaian belum dikonfigurasi.';
    return;
  }
  const payload = Object.fromEntries(new FormData(form));
  for (const name of Object.keys(factors)) payload[name] = Number(payload[name]);
  button.disabled = true;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 20000);
  feedback.textContent = 'Mengirim penilaian…';
  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify(payload),
      signal: controller.signal,
    });
    const body = await response.json();
    if (!response.ok || body.success !== true) {
      feedback.dataset.error = 'true';
      feedback.textContent = body.errors?.join(' ') || 'Layanan penilaian belum dapat memproses permintaan.';
      return;
    }
    document.querySelector('#score').textContent = body.data.total_skor;
    document.querySelector('#status').textContent = body.data.status.replaceAll('_', ' ').toLowerCase();
    document.querySelector('#label').textContent = body.data.label;
    result.hidden = false;
    feedback.textContent = body.log_id ? 'Hasil berhasil disimpan.' : 'Hasil berhasil dihitung.';
  } catch {
    feedback.dataset.error = 'true';
    feedback.textContent = 'Layanan tidak bisa dijangkau. Periksa koneksi dan status workflow.';
  } finally {
    clearTimeout(timeout);
    button.disabled = false;
  }
});

const registerForm = document.querySelector('#register-form');
const registerFeedback = document.querySelector('#register-feedback');
const continueLink = document.querySelector('#continue-to-score');
registerForm.addEventListener('input', () => {
  registerFeedback.textContent = '';
  continueLink.hidden = true;
});
registerForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  const btn = registerForm.querySelector('button');
  const payload = Object.fromEntries(new FormData(registerForm));
  registerFeedback.dataset.error = 'false';
  continueLink.hidden = true;
  let url;
  try {
    url = new URL(window.NEXA_PREDICT_URL);
    if (!url.pathname.endsWith('/webhook/predict')) throw new Error('Production URL required');
    url.pathname = url.pathname.replace(/predict$/, 'register-umkm');
  } catch {
    registerFeedback.dataset.error = 'true';
    registerFeedback.textContent = 'Isi Production URL pada pengaturan website.';
    return;
  }
  btn.disabled = true;
  registerFeedback.textContent = 'Mendaftarkan usaha…';
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 20000);
  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify(payload),
      signal: controller.signal,
    });
    const result = await response.json();
    if (!response.ok || !result.success) {
      registerFeedback.dataset.error = 'true';
      registerFeedback.textContent = result.errors?.join(' ') || 'Registrasi belum berhasil.';
      return;
    }
    registerFeedback.textContent = 'Terdaftar dengan ID ' + result.data.id_umkm + '.';
    form.elements.id_umkm.value = result.data.id_umkm;
    form.elements.id_umkm.dispatchEvent(new Event('input', {bubbles:true}));
    continueLink.hidden = false;
  } catch {
    registerFeedback.dataset.error = 'true';
    registerFeedback.textContent = 'Layanan registrasi belum bisa dijangkau.';
  } finally {
    clearTimeout(timeout);
    btn.disabled = false;
  }
});

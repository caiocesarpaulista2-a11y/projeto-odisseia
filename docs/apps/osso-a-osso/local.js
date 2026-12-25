// Entrega os modelos 3D guardados em modelos/*.js no lugar de baixá-los
(() => {
  const real = window.fetch.bind(window);
  const load = (id) => new Promise((ok, no) => {
    const s = document.createElement('script');
    s.src = 'modelos/' + id + '.js';
    s.onload = ok;
    s.onerror = () => no(new Error('Modelo não encontrado: ' + id));
    document.head.append(s);
  });
  window.fetch = async (input, init) => {
    const url = typeof input === 'string' ? input : input.url ?? String(input);
    const m = /models\/([\w-]+)\.glb/.exec(url);
    if (!m) return real(input, init);
    if (!window.__modelos?.[m[1]]) await load(m[1]);
    const bin = atob(window.__modelos[m[1]]);
    delete window.__modelos[m[1]];
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new Response(bytes, {headers: {'Content-Type': 'model/gltf-binary'}});
  };
})();

/* Fumble app: cart, sizes, filter and event registration. No libraries. */
(function () {
  'use strict';

  const PRODUCTS = {
    'T-shirt-green': { name: 'T-shirt green', price: 24.99, image: 'Images/shirt-green.webp' },
    'T-shirt-black': { name: 'T-shirt black', price: 24.99, image: 'Images/shirt-black.webp' },
    'Cap': { name: 'Cap', price: 9.99, image: 'Images/cap.webp' },
    'Notebook': { name: 'Notebook', price: 9.99, image: 'Images/notebook.webp' },
    'Pen': { name: 'Pen', price: 1.99, image: 'Images/pen.webp' },
    'Sticky-notes': { name: 'Sticky notes', price: 4.99, image: 'Images/sticky-notes.webp' },
    'Squishie': { name: 'Squishie', price: 9.99, image: 'Images/squishie.webp' },
    'Stickers': { name: 'Stickers', price: 1.99, image: 'Images/stickers.webp' }
  };
  const MAX = 20;
  const euro = (n) => '€' + n.toFixed(2);

  // localStorage can be blocked (private window), so keep a copy in memory.
  const memory = {};
  function load(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (e) {
      return key in memory ? memory[key] : fallback;
    }
  }
  function save(key, value) {
    memory[key] = value;
    try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) { /* memory copy is used */ }
  }

  // The cart is a list of { id, size, qty }. Unknown or broken lines are dropped.
  function getCart() {
    const cart = load('fumble-cart', []);
    return Array.isArray(cart) ? cart.filter((l) => l && PRODUCTS[l.id] && l.qty > 0) : [];
  }
  function setCart(cart) {
    save('fumble-cart', cart);
    showCount();
  }
  const clamp = (n) => Math.min(MAX, Math.max(1, Math.round(Number(n)) || 1));

  function showCount() {
    const total = getCart().reduce((sum, l) => sum + l.qty, 0);
    document.querySelectorAll('[data-cart-count]').forEach((el) => {
      el.hidden = total === 0;
      el.textContent = total;
      el.setAttribute('aria-label', total + ' in cart');
    });
  }

  let toastTimer;
  function toast(text) {
    const el = document.querySelector('[data-toast]');
    if (!el) return;
    el.textContent = text;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), 2600);
  }

  function initProduct() {
    const form = document.querySelector('[data-add]');
    if (!form) return;
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const id = form.dataset.add;
      const data = new FormData(form);
      const size = data.get('size') || '';
      const qty = clamp(data.get('qty'));
      const cart = getCart();
      const line = cart.find((l) => l.id === id && l.size === size);
      if (line) line.qty = clamp(line.qty + qty);
      else cart.push({ id, size, qty });
      setCart(cart);
      toast(PRODUCTS[id].name + (size ? ' (' + size + ')' : '') + ' added to cart');
    });
  }

  function initFilter() {
    const buttons = document.querySelectorAll('[data-filter]');
    buttons.forEach((button) => button.addEventListener('click', () => {
      buttons.forEach((b) => b.setAttribute('aria-pressed', String(b === button)));
      document.querySelectorAll('[data-products] [data-kind]').forEach((card) => {
        card.hidden = button.dataset.filter !== 'all' && card.dataset.kind !== button.dataset.filter;
      });
    }));
  }

  function initEvents() {
    document.querySelectorAll('[data-event]').forEach((card) => {
      const id = card.dataset.event;
      const button = card.querySelector('[data-register]');
      const count = card.querySelector('[data-attendees]');
      const draw = () => {
        const going = load('fumble-events', []).includes(id);
        button.setAttribute('aria-pressed', String(going));
        button.textContent = going ? 'Cancel registration' : 'Register';
        count.textContent = Number(count.dataset.attendees) + (going ? 1 : 0);
        card.classList.toggle('going', going);
      };
      button.addEventListener('click', () => {
        const list = load('fumble-events', []);
        const going = list.includes(id);
        save('fumble-events', going ? list.filter((x) => x !== id) : list.concat(id));
        draw();
        toast(going ? 'Registration cancelled' : 'You are registered. See you there!');
      });
      draw();
    });
  }

  function initCart() {
    const root = document.querySelector('[data-cart]');
    if (!root) return;

    const draw = () => {
      const cart = getCart();
      if (!cart.length) {
        root.innerHTML = '<div class="empty"><h2>Your cart is empty</h2>' +
          '<p>Add products to get started.</p><a class="btn" href="shop.html">Browse the shop</a></div>';
        return;
      }
      const total = cart.reduce((sum, l) => sum + l.qty * PRODUCTS[l.id].price, 0);
      root.innerHTML = '<div class="cart"><ul class="lines">' + cart.map((l, i) => {
        const p = PRODUCTS[l.id];
        return '<li><img src="' + p.image + '" alt="" width="96" height="96">' +
          '<div><a href="' + l.id + '.html">' + p.name + '</a>' +
          (l.size === '' ? '' : '<span>Size ' + ['XS', 'S', 'M', 'L'].find((s) => s === l.size) + '</span>') +
          '<span>' + euro(p.price) + '</span></div>' +
          '<label><span class="sr">Quantity of ' + p.name + '</span>' +
          '<input type="number" min="1" max="' + MAX + '" value="' + clamp(l.qty) + '" data-line="' + i + '"></label>' +
          '<strong>' + euro(p.price * l.qty) + '</strong>' +
          '<button type="button" class="remove" data-remove="' + i + '">Remove<span class="sr"> ' + p.name + '</span></button></li>';
      }).join('') + '</ul><div class="total"><p>Total <strong>' + euro(total) + '</strong></p>' +
        '<button class="btn" type="button" data-order>Place order</button>' +
        '<p class="note">This is a student project: no payment is taken and nothing is shipped.</p></div></div>';
    };

    root.addEventListener('change', (e) => {
      const i = e.target.dataset.line;
      if (i === undefined) return;
      const cart = getCart();
      cart[i].qty = clamp(e.target.value);
      setCart(cart);
      draw();
    });
    root.addEventListener('click', (e) => {
      const remove = e.target.closest('[data-remove]');
      if (remove) {
        const cart = getCart();
        const gone = cart.splice(Number(remove.dataset.remove), 1)[0];
        setCart(cart);
        draw();
        toast(PRODUCTS[gone.id].name + ' removed');
      } else if (e.target.closest('[data-order]')) {
        setCart([]);
        root.innerHTML = '<div class="empty"><h2>Order placed</h2>' +
          '<p>Thanks for testing the shop. Nothing was charged.</p><a class="btn" href="shop.html">Back to the shop</a></div>';
      }
    });
    draw();
  }

  function initPage() {
    showCount();
    initProduct();
    initFilter();
    initEvents();
    initCart();
  }

  window.initPage = initPage;
  initPage();
})();

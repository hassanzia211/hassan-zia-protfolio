const money = new Intl.NumberFormat('en-PK', { style: 'currency', currency: 'PKR', maximumFractionDigits: 0 });

function node(tag, value, className) {
  const element = document.createElement(tag);
  if (value) element.textContent = value;
  if (className) element.className = className;
  return element;
}

function control(label, action, className = 'demo-button') {
  const button = node('button', label, className);
  button.type = 'button';
  button.addEventListener('click', action);
  return button;
}

function status(message) {
  const output = node('p', message, 'demo-status');
  output.setAttribute('aria-live', 'polite');
  output.setAttribute('aria-atomic', 'true');
  return output;
}

function pointOfSale(demo) {
  const items = [
    { name: 'Notebook', price: 340, stock: 3 },
    { name: 'Pen set', price: 180, stock: 4 },
    { name: 'Desk pad', price: 520, stock: 2 },
  ];
  const cart = new Map();
  let total = 0;
  let units = 0;
  const output = status('Cart is empty.');
  const list = node('div', '', 'demo-list');
  const checkout = control('Complete sale', () => {
    const receipt = `Sale complete · ${units} ${units === 1 ? 'item' : 'items'} · ${money.format(total)}`;
    cart.clear();
    total = 0;
    units = 0;
    checkout.disabled = true;
    output.textContent = receipt;
  });
  checkout.disabled = true;
  for (const item of items) {
    const row = node('div', '', 'demo-row');
    const label = node('div', '');
    const stock = node('small', `${money.format(item.price)} · ${item.stock} in stock`);
    label.append(node('strong', item.name), stock);
    const add = control('Add', () => {
      item.stock -= 1;
      units += 1;
      total += item.price;
      cart.set(item.name, (cart.get(item.name) ?? 0) + 1);
      stock.textContent = `${money.format(item.price)} · ${item.stock} in stock`;
      add.disabled = item.stock === 0;
      checkout.disabled = false;
      const summary = [...cart].map(([name, count]) => `${count} × ${name}`).join(', ');
      output.textContent = `${summary} · ${money.format(total)}`;
    });
    add.setAttribute('aria-label', `Add ${item.name}`);
    row.append(label, add);
    list.append(row);
  }
  demo.append(node('p', 'Add an item to update both stock and the bill.'), list, output, checkout);
}

function mergeByDistance(drivers) {
  if (drivers.length <= 1) return drivers;
  const middle = Math.floor(drivers.length / 2);
  const left = mergeByDistance(drivers.slice(0, middle));
  const right = mergeByDistance(drivers.slice(middle));
  const result = [];
  let a = 0;
  let b = 0;
  while (a < left.length && b < right.length) {
    if (left[a].distance <= right[b].distance) result.push(left[a++]);
    else result.push(right[b++]);
  }
  return result.concat(left.slice(a), right.slice(b));
}

function dispatch(demo) {
  const drivers = [
    { id: 'D07', distance: 3.2 },
    { id: 'D12', distance: 1.4 },
    { id: 'D03', distance: 2.1 },
  ];
  const byId = new Map(drivers.map(driver => [driver.id, driver]));
  const list = node('ol', '', 'demo-list driver-list');
  const output = status('Drivers are shown in their original order.');

  function showDrivers(order) {
    list.replaceChildren();
    for (const { id, distance } of order) {
      const row = node('li', '', 'demo-row');
      row.append(node('strong', `Driver ${id}`), node('span', `${distance} km`));
      list.append(row);
    }
  }

  const rank = control('Rank by distance', () => {
    const ranked = mergeByDistance(drivers);
    showDrivers(ranked);
    output.textContent = `Closest driver is ${ranked[0].id} at ${ranked[0].distance} km.`;
  });
  const label = node('label', 'Driver ID', 'demo-lookup');
  const input = node('input', '');
  input.placeholder = 'e.g. D12';
  input.maxLength = 5;
  label.append(input);
  const form = node('form', '', 'demo-actions');
  form.append(label, node('button', 'Look up', 'demo-button'));
  form.addEventListener('submit', event => {
    event.preventDefault();
    const driver = byId.get(input.value.trim().toUpperCase());
    output.textContent = driver ? `Driver ${driver.id} is ${driver.distance} km away.` : 'No matching driver. Try D07, D12, or D03.';
  });
  showDrivers(drivers);
  demo.append(node('p', 'Rank sample drivers with merge sort or look one up by ID.'), list, rank, form, output);
}

function hotel(demo) {
  const rooms = [
    { name: 'Room 101', type: 'Standard' },
    { name: 'Room 204', type: 'Deluxe' },
    { name: 'Room 302', type: 'Suite' },
  ];
  const output = status('Three rooms are available.');
  const list = node('div', '', 'demo-list');
  for (const room of rooms) {
    let reserved = false;
    const row = node('div', '', 'demo-row');
    const label = node('div', '');
    const state = node('small', `${room.type} · Available`);
    label.append(node('strong', room.name), state);
    const button = control('Reserve', () => {
      reserved = !reserved;
      state.textContent = `${room.type} · ${reserved ? 'Reserved' : 'Available'}`;
      button.textContent = reserved ? 'Cancel' : 'Reserve';
      button.setAttribute('aria-label', `${reserved ? 'Cancel' : 'Reserve'} ${room.name}`);
      output.textContent = reserved ? `${room.name} reserved.` : `Reservation cancelled. ${room.name} is available.`;
    });
    button.setAttribute('aria-label', `Reserve ${room.name}`);
    row.append(label, button);
    list.append(row);
  }
  demo.append(node('p', 'Reserve a sample room or cancel to make it available again.'), list, output);
}

const demos = { pos: pointOfSale, dispatch, hotel };

export function createProjectDemo(type) {
  const view = node('section', '', 'project-demo');
  view.append(node('h3', 'Try the demo'), node('span', 'Interactive example using sample data', 'demo-note'));
  demos[type](view);
  return view;
}

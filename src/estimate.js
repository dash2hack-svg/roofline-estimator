const quantity = (value) => Math.max(0, Math.ceil(value));

export function updateRoofPlane(planes, id, patch) {
  const measurementChanged = ['length', 'width', 'pitch'].some((field) => Object.hasOwn(patch, field));
  return planes.map((plane) => plane.id === id
    ? { ...plane, ...patch, ...(measurementChanged ? { verified: false } : {}) }
    : plane);
}

export function calculateEstimate(job, catalog) {
  const planes = job.planes.filter((plane) => {
    const length = Number(plane.length) || 0;
    const width = Number(plane.width) || 0;
    return length > 0 && width > 0;
  }).map((plane) => {
    const length = Number(plane.length) || 0;
    const width = Number(plane.width) || 0;
    const pitch = Number(plane.pitch) || 0;
    const pitchFactor = Math.sqrt(1 + Math.pow(pitch / 12, 2));
    const area = length * width * pitchFactor;
    return { ...plane, area };
  });
  const surfaceArea = planes.reduce((total, plane) => total + plane.area, 0);
  const squares = surfaceArea / 100;
  const adjustedSquares = squares * (1 + job.waste / 100);
  const selected = {
    shingle: catalog.shingle.find((item) => item.id === job.selected.shingle) || catalog.shingle[0],
    underlayment: catalog.underlayment.find((item) => item.id === job.selected.underlayment) || catalog.underlayment[0],
    ice: catalog.ice.find((item) => item.id === job.selected.ice) || catalog.ice[0],
    ridge: catalog.ridge.find((item) => item.id === job.selected.ridge) || catalog.ridge[0],
  };
  const quantities = {
    shingle: quantity(adjustedSquares * (selected.shingle?.packSize || 3)),
    underlayment: quantity(adjustedSquares / (selected.underlayment?.coverage || 10)),
    ice: quantity((adjustedSquares * 0.3) / (selected.ice?.coverage || 2)),
    ridge: quantity((Math.sqrt(Math.max(0, surfaceArea)) * 1.8) / (selected.ridge?.coverage || 30)),
  };
  const materialCost = quantities.shingle * selected.shingle.price + quantities.underlayment * selected.underlayment.price + quantities.ice * selected.ice.price + quantities.ridge * selected.ridge.price;
  const laborCost = squares * job.laborRate;
  const directCost = materialCost + laborCost + job.tearOff + job.disposal + job.permit;
  const tax = (materialCost + job.permit) * (job.tax / 100);
  const subtotal = directCost + tax;
  const verifiedPlanes = job.planes.filter((plane) => {
    const length = Number(plane.length);
    const width = Number(plane.width);
    const pitch = Number(plane.pitch) || 0;
    return plane.verified && Number.isFinite(length) && length > 0
      && Number.isFinite(width) && width > 0 && Number.isFinite(pitch) && pitch >= 0;
  });
  const ready = job.planes.length > 0
    && planes.length === job.planes.length
    && verifiedPlanes.length === job.planes.length;
  return { surfaceArea, squares, adjustedSquares, selected, quantities, materialCost, laborCost, tax, directCost, subtotal, total: ready ? subtotal * (1 + job.markup / 100) : 0, ready };
}

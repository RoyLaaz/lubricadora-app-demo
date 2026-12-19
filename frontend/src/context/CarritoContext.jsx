import React, { createContext, useState, useContext, useEffect } from 'react';

const CarritoContext = createContext();

export const useCarrito = () => {
  const context = useContext(CarritoContext);
  if (!context) {
    throw new Error('useCarrito debe ser usado dentro de un CarritoProvider');
  }
  return context;
};

export const CarritoProvider = ({ children }) => {
  // Leer una sola vez y descartar entradas locales inválidas.
  const [items, setItems] = useState(() => {
    try {
      const guardado = JSON.parse(localStorage.getItem('carrito') || '[]');
      if (!Array.isArray(guardado)) return [];
      const ids = new Set();
      return guardado.filter(item => {
        const producto = item?.producto;
        const valido = Number.isInteger(producto?.id) && producto.id > 0 &&
          typeof producto.nombre === 'string' &&
          producto.precio !== null && producto.precio !== '' &&
          ['number', 'string'].includes(typeof producto.precio) &&
          Number.isFinite(Number(producto.precio)) && Number(producto.precio) >= 0 &&
          Number.isInteger(item.cantidad) && item.cantidad >= 1 && item.cantidad <= 999 &&
          !ids.has(producto.id);
        if (valido) ids.add(producto.id);
        return valido;
      }).slice(0, 100);
    } catch {
      return [];
    }
  });

  // Guardar carrito en localStorage cuando cambie
  useEffect(() => {
    localStorage.setItem('carrito', JSON.stringify(items));
  }, [items]);

  const agregarItem = (producto, cantidad = 1) => {
    if (!Number.isInteger(cantidad) || cantidad < 1 || cantidad > 999) return;
    setItems(prevItems => {
      const itemExistente = prevItems.find(item => item.producto.id === producto.id);
      
      if (itemExistente) {
        return prevItems.map(item =>
          item.producto.id === producto.id
            ? { ...item, cantidad: Math.min(999, item.cantidad + cantidad) }
            : item
        );
      }
      
      return prevItems.length >= 100 ? prevItems : [...prevItems, { producto, cantidad }];
    });
  };

  const eliminarItem = (productoId) => {
    setItems(prevItems => prevItems.filter(item => item.producto.id !== productoId));
  };

  const actualizarCantidad = (productoId, cantidad) => {
    if (!Number.isInteger(cantidad) || cantidad > 999) return;
    if (cantidad <= 0) {
      eliminarItem(productoId);
      return;
    }
    
    setItems(prevItems =>
      prevItems.map(item =>
        item.producto.id === productoId
          ? { ...item, cantidad }
          : item
      )
    );
  };

  const vaciarCarrito = () => {
    setItems([]);
  };

  const obtenerTotal = () => {
    return items.reduce((total, item) => {
      return total + (item.producto.precio * item.cantidad);
    }, 0);
  };

  const obtenerCantidadTotal = () => {
    return items.reduce((total, item) => total + item.cantidad, 0);
  };

  const value = {
    items,
    agregarItem,
    eliminarItem,
    actualizarCantidad,
    vaciarCarrito,
    obtenerTotal,
    obtenerCantidadTotal
  };

  return (
    <CarritoContext.Provider value={value}>
      {children}
    </CarritoContext.Provider>
  );
};
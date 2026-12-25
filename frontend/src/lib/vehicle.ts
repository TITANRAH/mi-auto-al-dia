type NamedItem = { id: number; name: string };

export type Vehicle = {
  id: number;
  plate: string;
  year: number;
  color: string | null;
  brand: NamedItem;
  model: NamedItem;
  client: NamedItem;
  hasOrders: boolean;
};

export type Brand = NamedItem & { models: NamedItem[] };

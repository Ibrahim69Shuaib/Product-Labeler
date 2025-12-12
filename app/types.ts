export interface Product {
  barcode: string | number;
  name: string;
  description: string;
  type: string;
}

export interface ContainerItem extends Product {
  quantity: number;
  timestamp: number;
}

export interface Container {
  containerId: string;
  name: string;
  items: ContainerItem[];
  description: string;
}
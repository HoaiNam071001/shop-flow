import { type Server } from 'node:http';

import request from 'supertest';

export type Created = { id: string };

export type SizeGroup = { id: string; values: { id: string; key: string }[] };

const post = async (server: Server, path: string, body: object, org?: string) => {
  const call = request(server).post(path);
  const response = await (org ? call.set('x-test-org', org) : call).send(body);
  return response;
};

/** Creates a product type with a filterable enum attribute `grade` (required) and a free `origin` text. */
export async function createCoffeeType(server: Server, org?: string): Promise<Created> {
  const response = await post(
    server,
    '/catalog/product-types',
    {
      key: 'coffee',
      name: 'Cà phê',
      attributes: [
        {
          key: 'grade',
          label: 'Hạng',
          dataType: 'enum',
          options: [
            { value: 'a', label: 'A' },
            { value: 'b', label: 'B' },
          ],
          required: true,
          filterable: true,
        },
        { key: 'origin', label: 'Xuất xứ', dataType: 'string' },
      ],
    },
    org,
  );
  return response.body as Created;
}

export async function createSizeGroup(server: Server, org?: string): Promise<SizeGroup> {
  const response = await post(
    server,
    '/catalog/option-groups',
    {
      key: 'size',
      name: 'Cỡ',
      values: [
        { key: 's', label: 'S' },
        { key: 'm', label: 'M' },
      ],
    },
    org,
  );
  return response.body as SizeGroup;
}

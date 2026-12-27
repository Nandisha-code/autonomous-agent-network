import { prisma } from "../../config/database";

export const create = (
  data: Parameters<typeof prisma.task.create>[0]["data"],
) => prisma.task.create({ data });
export const findMany = (ownerId: string) =>
  prisma.task.findMany({ where: { ownerId }, orderBy: { createdAt: "desc" } });
export const findById = (id: string) =>
  prisma.task.findUnique({
    where: { id },
    include: {
      timeline: { orderBy: { createdAt: "asc" } },
      results: { orderBy: { createdAt: "desc" } },
    },
  });
export const update = (
  id: string,
  data: Parameters<typeof prisma.task.update>[0]["data"],
) => prisma.task.update({ where: { id }, data });
export const remove = (id: string) => prisma.task.delete({ where: { id } });

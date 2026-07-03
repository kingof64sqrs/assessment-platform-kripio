import { prisma } from "@/lib/db";
import { SectionHeading } from "@/components/ui";
import { StructureManager } from "@/components/structure-manager";

export const dynamic = "force-dynamic";

export default async function StructurePage() {
  const colleges = await prisma.college.findMany({
    orderBy: { name: "asc" },
    include: {
      departments: { orderBy: { name: "asc" }, include: { _count: { select: { students: true } } } },
      batches: {
        orderBy: { name: "asc" },
        include: { _count: { select: { students: true, invites: true } } },
      },
    },
  });

  const shaped = colleges.map((c) => ({
    id: c.id,
    name: c.name,
    code: c.code,
    city: c.city,
    departments: c.departments.map((d) => ({
      id: d.id,
      name: d.name,
      studentCount: d._count.students,
    })),
    batches: c.batches.map((b) => ({
      id: b.id,
      name: b.name,
      year: b.year,
      studentCount: b._count.students,
      inviteCount: b._count.invites,
    })),
  }));

  return (
    <div>
      <SectionHeading
        kicker="Organisation"
        title="Colleges, departments & batches"
      />
      <StructureManager colleges={shaped} />
    </div>
  );
}

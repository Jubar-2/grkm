import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@prisma/client";

const adapter = new PrismaPg({
  connectionString: process.env.DATABASE_URL!,
});
const prisma = new PrismaClient({ adapter });

const studentNames = [
  "আরিফ হোসেন", "সাদিয়া ইসলাম", "মোঃ রাকিবুল হাসান", "তানজিলা আক্তার", "নাঈম আহমেদ",
  "নুসরাত জাহান", "ইমরান হোসেন", "মেহজাবিন চৌধুরী", "রিফাত হাসান", "সুমাইয়া আক্তার",
  "তৌহিদুল ইসলাম", "ফারজানা ইয়াসমিন", "আব্দুল্লাহ আল মামুন", "মারিয়া খাতুন", "সাকিবুল ইসলাম",
  "আফসানা মিম", "আশিকুর রহমান", "জান্নাতুল ফেরদৌস", "মাহমুদুল হাসান", "সাবিনা ইয়াসমিন",
  "শাহরিয়ার কবির", "তাসনিম জাহান", "মেহেদী হাসান", "রাবেয়া খাতুন", "আল আমিন",
  "সানজিদা ইসলাম", "মোস্তাফিজুর রহমান", "নাঈমা সুলতানা", "ফয়সাল আহমেদ", "লাবিবা আক্তার",
  "হাসিবুল ইসলাম", "ইশরাত জাহান", "রায়হান কবির", "সাদিয়া সুলতানা", "জুবায়ের হোসেন",
  "তামান্না আক্তার", "শাকিল আহমেদ", "মুনতাহা ইসলাম", "আব্দুর রহমান", "নাজমা খাতুন",
  "রুবেল মিয়া", "সুমাইয়া সিদ্দিকা", "সাইফুল ইসলাম", "মৌসুমী আক্তার", "আসিফ ইকবাল",
  "তানজিম হাসান", "নুসাইবা রহমান", "শরিফুল ইসলাম", "ফারিহা তাসনিম", "মোঃ ইমন হোসেন",
];

const classGrades = [6, 7, 8, 9, 10];
const subjects = ["বাংলা", "ইংরেজি", "গণিত"];
const exams = [
  { name: "Class Test", examNameBangla: "শ্রেণি অভীক্ষা", mark: 25, percentage: 100 },
  { name: "Multiple Choice", examNameBangla: "বহুনির্বাচনি", mark: 30, percentage: 75 },
  { name: "Written", examNameBangla: "রচনামূলক", mark: 70, percentage: 75 },
];

async function main() {
  const classes = new Map<number, number>();

  for (const grade of classGrades) {
    const name = `শ্রেণি ${grade}`;
    const existing = await prisma.class.findFirst({ where: { name }, select: { id: true } });
    const record = existing
      ? await prisma.class.update({ where: { id: existing.id }, data: { name } })
      : await prisma.class.create({ data: { name } });
    classes.set(grade, record.id);
  }

  for (let index = 0; index < studentNames.length; index++) {
    const grade = classGrades[Math.floor(index / 10)];
    const numberInClass = (index % 10) + 1;
    const roll = index + 1; // Unique roll number for each student
    const data = {
      name: studentNames[index],
      roll,
      classId: classes.get(grade)!,
    };
    const existing = await prisma.student.findUnique({
      where: {
        classId_roll: {
          classId: data.classId,
          roll,
        },
      },
      select: { id: true },
    });
    if (existing) {
      await prisma.student.update({ where: { id: existing.id }, data });
    } else {
      await prisma.student.create({ data });
    }
  }

  for (const name of subjects) {
    const existing = await prisma.subject.findFirst({ where: { name }, select: { id: true } });
    if (!existing) await prisma.subject.create({ data: { name } });
  }

  for (const exam of exams) {
    const existing = await prisma.exam.findFirst({ where: { name: exam.name }, select: { id: true } });
    if (existing) {
      await prisma.exam.update({ where: { id: existing.id }, data: exam });
    } else {
      await prisma.exam.create({ data: exam });
    }
  }

  console.log(`Seeded ${classGrades.length} classes and ${studentNames.length} students.`);
}

main().finally(() => prisma.$disconnect());

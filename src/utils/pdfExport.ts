"use client";

import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import { showError, showSuccess } from "@/utils/toast";
import { LessonType, BlockType, RoomType, UserType, StudentGroupType } from "@/lib/constants";

interface PDFExportParams {
  lessons: LessonType[];
  blocks: BlockType[];
  rooms: RoomType[];
  teachers: UserType[];
  studentGroups: StudentGroupType[];
  title: string;
  selectedDay: string;
}

export const exportTimetableToPDF = (params: PDFExportParams) => {
  try {
    const { lessons, blocks, rooms, teachers, studentGroups, title, selectedDay } = params;

    // Create new PDF document
    const doc = new jsPDF({
      orientation: "landscape",
      unit: "mm"
    });

    // Add title
    doc.setFontSize(18);
    doc.text(title, 14, 20);
    doc.setFontSize(12);
    doc.text(`Day: ${selectedDay}`, 14, 30);

    // Prepare data for the table
    const dayBlocks = blocks.filter(block => block.day === selectedDay);

    const tableData = dayBlocks.map(block => {
      const lesson = lessons.find(l => l.blockId === block.id);
      const teacher = teachers.find(t => t.uid === lesson?.teacherId);
      const room = rooms.find(r => r.id === lesson?.roomId);
      const group = studentGroups.find(g => g.id === lesson?.studentGroupId);

      return [
        block.period.toString(),
        `${block.startTime} - ${block.endTime}`,
        lesson?.subject || '-',
        teacher?.name || '-',
        room?.name || '-',
        group?.name || '-'
      ];
    });

    // Add table using the autoTable function
    autoTable(doc, {
      head: [['Period', 'Time', 'Subject', 'Teacher', 'Room', 'Group']],
      body: tableData,
      startY: 40,
      styles: {
        fontSize: 8,
        cellPadding: 2,
        halign: 'left'
      },
      headStyles: {
        fillColor: [41, 128, 185],
        textColor: [255, 255, 255],
        fontStyle: 'bold'
      },
      alternateRowStyles: {
        fillColor: [245, 245, 245]
      }
    });

    // Add footer
    const pageCount = (doc as any).internal.getNumberOfPages();
    for (let i = 1; i <= pageCount; i++) {
      (doc as any).setPage(i);
      doc.setFontSize(8);
      doc.text(`Generated on ${new Date().toLocaleDateString()} ${new Date().toLocaleTimeString()}`, 14, (doc.internal.pageSize.height - 10));
      doc.text(`Page ${i} of ${pageCount}`, (doc.internal.pageSize.width - 14), (doc.internal.pageSize.height - 10));
    }

    // Save the PDF
    doc.save(`${title}_${selectedDay}_${new Date().toISOString().slice(0, 10)}.pdf`);

    showSuccess("Timetable exported to PDF successfully!");
  } catch (error) {
    console.error("Error exporting to PDF:", error);
    showError("Failed to export timetable to PDF");
  }
};
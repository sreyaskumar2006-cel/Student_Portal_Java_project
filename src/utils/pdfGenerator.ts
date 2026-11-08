import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { User, AcademicRecord } from '../types';

export function generateAcademicReportPDF(user: User, academic: AcademicRecord) {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();

  // 1. Institutional Header Background
  doc.setFillColor(7, 14, 30); // #070e1e
  doc.rect(0, 0, pageWidth, 42, 'F');

  // Cyan accent line
  doc.setFillColor(6, 182, 212); // #06b6d4
  doc.rect(0, 42, pageWidth, 2.5, 'F');

  // BMCE Badge Icon
  doc.setFillColor(15, 23, 42);
  doc.roundedRect(14, 8, 24, 26, 3, 3, 'F');
  doc.setDrawColor(6, 182, 212);
  doc.setLineWidth(0.5);
  doc.roundedRect(14, 8, 24, 26, 3, 3, 'S');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.setTextColor(34, 211, 238); // Cyan
  doc.text('BMCE', 26, 24, { align: 'center' });

  // College Titles
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.setTextColor(255, 255, 255);
  doc.text('BASELIOS MATHEWS II COLLEGE OF ENGINEERING', 44, 16);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(148, 163, 184); // Slate 400
  doc.text('Lake View, Sasthamcotta, Kollam, Kerala - 690520 | Affiliated to KTU', 44, 22);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(56, 189, 248); // Sky blue
  doc.text('OFFICE OF ACADEMIC AFFAIRS - STUDENT PROGRESS & PERFORMANCE REPORT', 44, 28);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(100, 116, 139);
  const reportDate = new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
  doc.text(`Generated: ${reportDate} | Ref: KTU-PR-${user.studentId || 'BMCE'}-${Date.now().toString().slice(-6)}`, 44, 34);

  // 2. Student Identification Section
  doc.setFillColor(248, 250, 252); // Light background
  doc.roundedRect(14, 48, pageWidth - 28, 30, 2, 2, 'F');
  doc.setDrawColor(226, 232, 240);
  doc.setLineWidth(0.3);
  doc.roundedRect(14, 48, pageWidth - 28, 30, 2, 2, 'S');

  // Left Column
  doc.setFontSize(8);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(71, 85, 105);
  doc.text('STUDENT NAME:', 18, 55);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(15, 23, 42);
  doc.text(user.name.toUpperCase(), 48, 55);

  doc.setFont('helvetica', 'bold');
  doc.setTextColor(71, 85, 105);
  doc.text('STUDENT ROLL ID:', 18, 62);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(2, 132, 199);
  doc.text(user.studentId || 'BMC24CS083', 48, 62);

  doc.setFont('helvetica', 'bold');
  doc.setTextColor(71, 85, 105);
  doc.text('DEPARTMENT:', 18, 69);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(15, 23, 42);
  doc.text(user.department, 48, 69);

  // Right Column
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(71, 85, 105);
  doc.text('SEMESTER / CLASS:', 115, 55);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(15, 23, 42);
  doc.text(`Semester ${user.semester || academic.semester || 5} (B.Tech)`, 152, 55);

  doc.setFont('helvetica', 'bold');
  doc.setTextColor(71, 85, 105);
  doc.text('CLASS ROLL NO:', 115, 62);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(15, 23, 42);
  doc.text(String(user.rollNo || 41), 152, 62);

  doc.setFont('helvetica', 'bold');
  doc.setTextColor(71, 85, 105);
  doc.text('COLLEGE EMAIL:', 115, 69);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(15, 23, 42);
  doc.text(user.email, 152, 69);

  // 3. Academic Summary Cards (4 Badges)
  const cardY = 82;
  const cardW = (pageWidth - 28 - 9) / 4;
  const cardH = 17;

  // SGPA
  doc.setFillColor(238, 242, 255); // Indigo 50
  doc.roundedRect(14, cardY, cardW, cardH, 2, 2, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.setTextColor(79, 70, 229);
  doc.text('CUMULATIVE GPA', 14 + cardW / 2, cardY + 6, { align: 'center' });
  doc.setFontSize(11);
  doc.text(`${academic.gpa.toFixed(2)} / 10.0`, 14 + cardW / 2, cardY + 13, { align: 'center' });

  // Attendance
  doc.setFillColor(236, 253, 245); // Emerald 50
  doc.roundedRect(14 + cardW + 3, cardY, cardW, cardH, 2, 2, 'F');
  doc.setFontSize(7.5);
  doc.setTextColor(5, 150, 105);
  doc.text('TOTAL ATTENDANCE', 14 + cardW + 3 + cardW / 2, cardY + 6, { align: 'center' });
  doc.setFontSize(11);
  doc.text(`${academic.attendancePercentage.toFixed(1)}%`, 14 + cardW + 3 + cardW / 2, cardY + 13, { align: 'center' });

  // Last Exam Grade
  doc.setFillColor(240, 249, 255); // Sky 50
  doc.roundedRect(14 + (cardW + 3) * 2, cardY, cardW, cardH, 2, 2, 'F');
  doc.setFontSize(7.5);
  doc.setTextColor(2, 132, 199);
  doc.text('SERIES TEST GRADE', 14 + (cardW + 3) * 2 + cardW / 2, cardY + 6, { align: 'center' });
  doc.setFontSize(11);
  doc.text(`Grade ${academic.lastExamGrade}`, 14 + (cardW + 3) * 2 + cardW / 2, cardY + 13, { align: 'center' });

  // Backlogs
  doc.setFillColor(254, 242, 242); // Rose 50
  doc.roundedRect(14 + (cardW + 3) * 3, cardY, cardW, cardH, 2, 2, 'F');
  doc.setFontSize(7.5);
  doc.setTextColor(225, 29, 72);
  doc.text('ACTIVE BACKLOGS', 14 + (cardW + 3) * 3 + cardW / 2, cardY + 6, { align: 'center' });
  doc.setFontSize(11);
  doc.text(`${academic.backlogs} Backlogs`, 14 + (cardW + 3) * 3 + cardW / 2, cardY + 13, { align: 'center' });

  // 4. Section Title: Internal Assessment & Course Grades Table
  let currentY = 104;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(15, 23, 42);
  doc.text('1. Course Performance & Internal Assessments', 14, currentY);

  const gradeTableData = academic.grades.map(g => [
    g.subjectCode,
    g.subjectName,
    String(g.credits),
    `${g.internal1}/50`,
    `${g.internal2}/50`,
    `${g.assignment}/10`,
    `${g.totalInternal.toFixed(1)}/50`,
    g.grade,
  ]);

  autoTable(doc, {
    startY: currentY + 3,
    head: [['Code', 'Course Title', 'Credits', 'Series 1', 'Series 2', 'Assgn.', 'Total Int.', 'Grade']],
    body: gradeTableData,
    theme: 'grid',
    styles: {
      fontSize: 8,
      cellPadding: 2.2,
      textColor: [30, 41, 59],
      lineColor: [226, 232, 240],
      lineWidth: 0.2,
    },
    headStyles: {
      fillColor: [15, 23, 42],
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      halign: 'center',
    },
    columnStyles: {
      0: { fontStyle: 'bold', halign: 'center', cellWidth: 20 },
      1: { cellWidth: 'auto' },
      2: { halign: 'center', cellWidth: 16 },
      3: { halign: 'center', cellWidth: 17 },
      4: { halign: 'center', cellWidth: 17 },
      5: { halign: 'center', cellWidth: 16 },
      6: { halign: 'center', cellWidth: 18, fontStyle: 'bold' },
      7: { halign: 'center', cellWidth: 16, fontStyle: 'bold' },
    },
    margin: { left: 14, right: 14 },
  });

  // 5. Section Title: Subject-Wise Attendance Breakdown Table
  // @ts-ignore
  currentY = doc.lastAutoTable.finalY + 9;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(15, 23, 42);
  doc.text('2. Course-Wise Attendance Record (Minimum 75% Required for KTU Exam)', 14, currentY);

  const attendanceTableData = academic.attendanceBreakdown.map(a => [
    a.subjectCode,
    a.subjectName,
    String(a.totalClasses),
    String(a.attendedClasses),
    `${a.percentage.toFixed(1)}%`,
    a.percentage >= 85 ? 'Eligible (Honors)' : a.percentage >= 75 ? 'Eligible' : 'Shortage',
  ]);

  autoTable(doc, {
    startY: currentY + 3,
    head: [['Course Code', 'Subject Name', 'Total Classes', 'Attended', 'Attendance %', 'Status']],
    body: attendanceTableData,
    theme: 'grid',
    styles: {
      fontSize: 8,
      cellPadding: 2.2,
      textColor: [30, 41, 59],
      lineColor: [226, 232, 240],
      lineWidth: 0.2,
    },
    headStyles: {
      fillColor: [15, 23, 42],
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      halign: 'center',
    },
    columnStyles: {
      0: { fontStyle: 'bold', halign: 'center', cellWidth: 26 },
      1: { cellWidth: 'auto' },
      2: { halign: 'center', cellWidth: 24 },
      3: { halign: 'center', cellWidth: 24 },
      4: { halign: 'center', cellWidth: 26, fontStyle: 'bold' },
      5: { halign: 'center', cellWidth: 32, fontStyle: 'bold' },
    },
    didParseCell: (data) => {
      if (data.section === 'body' && data.column.index === 5) {
        const text = String(data.cell.raw);
        if (text.includes('Honors')) {
          data.cell.styles.textColor = [5, 150, 105]; // Green
        } else if (text === 'Eligible') {
          data.cell.styles.textColor = [2, 132, 199]; // Blue
        } else {
          data.cell.styles.textColor = [225, 29, 72]; // Red
        }
      }
    },
    margin: { left: 14, right: 14 },
  });

  // 6. Signatures and Institutional Endorsement Footer
  const footerY = pageHeight - 34;

  // Divider line
  doc.setDrawColor(203, 213, 225);
  doc.setLineWidth(0.3);
  doc.line(14, footerY, pageWidth - 14, footerY);

  // Signatures
  doc.setFontSize(7.5);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(71, 85, 105);

  doc.text('Prepared by: Student Portal System', 14, footerY + 6);
  doc.text('Faculty Advisor: Prof. Dr. Anoop Sreekumar R S', 75, footerY + 6);
  doc.text('Head of Department: Dr. S. Jose (CSE)', 140, footerY + 6);

  doc.setFont('helvetica', 'bold');
  doc.text('Verified Digital Document', 14, footerY + 11);
  doc.text('Seal / Signature: [Academic Affairs]', 75, footerY + 11);
  doc.text('Principal / Dean of Academics', 140, footerY + 11);

  // Legal disclaimer
  doc.setFillColor(241, 245, 249);
  doc.rect(0, pageHeight - 12, pageWidth, 12, 'F');
  doc.setFontSize(7);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(100, 116, 139);
  doc.text(
    'This is an authentic computer-generated academic transcript from the BMCE Student Portal (NOVA). Valid for institutional records.',
    pageWidth / 2,
    pageHeight - 6,
    { align: 'center' }
  );

  // Trigger browser download
  const cleanId = (user.studentId || 'STUDENT').replace(/[^a-zA-Z0-9]/g, '_');
  doc.save(`BMCE_Academic_Progress_Report_${cleanId}_Sem${user.semester || 5}.pdf`);
}

import { NextRequest, NextResponse } from "next/server";
import React from "react";
import {
  Document,
  Page,
  Text,
  View,
  StyleSheet,
  renderToBuffer,
} from "@react-pdf/renderer";
import type { ResearchResult } from "@/lib/types";

export const runtime = "nodejs";

const styles = StyleSheet.create({
  page: {
    padding: 40,
    fontSize: 10,
    fontFamily: "Helvetica",
    color: "#1a1f2b",
  },
  stamp: {
    fontSize: 9,
    color: "#8A6A2C",
    letterSpacing: 2,
    marginBottom: 4,
    textTransform: "uppercase",
  },
  title: {
    fontSize: 22,
    fontFamily: "Helvetica-Bold",
    marginBottom: 2,
  },
  subtitle: {
    fontSize: 11,
    color: "#555",
    marginBottom: 16,
  },
  hr: {
    borderBottomWidth: 1,
    borderBottomColor: "#cccccc",
    marginBottom: 14,
  },
  sectionTitle: {
    fontSize: 13,
    fontFamily: "Helvetica-Bold",
    marginTop: 16,
    marginBottom: 8,
    color: "#0B1220",
    textTransform: "uppercase",
    letterSpacing: 1,
  },
  row: {
    flexDirection: "row",
    marginBottom: 4,
  },
  label: {
    width: 100,
    fontFamily: "Helvetica-Bold",
    color: "#444",
  },
  value: {
    flex: 1,
  },
  paragraph: {
    marginBottom: 8,
    lineHeight: 1.5,
  },
  bulletRow: {
    flexDirection: "row",
    marginBottom: 4,
  },
  bullet: {
    width: 12,
  },
  bulletText: {
    flex: 1,
    lineHeight: 1.4,
  },
  competitorRow: {
    flexDirection: "row",
    paddingVertical: 5,
    borderBottomWidth: 1,
    borderBottomColor: "#eeeeee",
  },
  competitorName: {
    flex: 1,
    fontFamily: "Helvetica-Bold",
  },
  competitorSite: {
    flex: 1,
    color: "#3FB6A8",
  },
  footer: {
    position: "absolute",
    bottom: 24,
    left: 40,
    right: 40,
    fontSize: 8,
    color: "#999",
    textAlign: "center",
  },
});

function ReportDocument({ data }: { data: ResearchResult }) {
  const { company, competitors, sources } = data;
  const generatedAt = new Date().toLocaleString();

  return React.createElement(
    Document,
    { title: `${company.companyName} - Intelligence Report` },
    React.createElement(
      Page,
      { size: "A4", style: styles.page },
      React.createElement(Text, { style: styles.stamp }, "Company Intelligence Report"),
      React.createElement(Text, { style: styles.title }, company.companyName),
      React.createElement(
        Text,
        { style: styles.subtitle },
        `${company.website} · Generated ${generatedAt}`
      ),
      React.createElement(View, { style: styles.hr }),

      React.createElement(Text, { style: styles.sectionTitle }, "Company Information"),
      React.createElement(
        View,
        { style: styles.row },
        React.createElement(Text, { style: styles.label }, "Website"),
        React.createElement(Text, { style: styles.value }, company.website)
      ),
      React.createElement(
        View,
        { style: styles.row },
        React.createElement(Text, { style: styles.label }, "Phone"),
        React.createElement(Text, { style: styles.value }, company.phone || "Not available")
      ),
      React.createElement(
        View,
        { style: styles.row },
        React.createElement(Text, { style: styles.label }, "Address"),
        React.createElement(Text, { style: styles.value }, company.address || "Not available")
      ),

      React.createElement(Text, { style: styles.sectionTitle }, "Summary"),
      React.createElement(Text, { style: styles.paragraph }, company.summary || "Not available"),

      React.createElement(Text, { style: styles.sectionTitle }, "Products / Services"),
      ...(company.products.length
        ? company.products.map((p, i) =>
            React.createElement(
              View,
              { style: styles.bulletRow, key: `p-${i}` },
              React.createElement(Text, { style: styles.bullet }, "•"),
              React.createElement(Text, { style: styles.bulletText }, p)
            )
          )
        : [React.createElement(Text, { style: styles.paragraph, key: "p-none" }, "Not available")]),

      React.createElement(Text, { style: styles.sectionTitle }, "AI-Generated Pain Points"),
      ...(company.painPoints.length
        ? company.painPoints.map((p, i) =>
            React.createElement(
              View,
              { style: styles.bulletRow, key: `pp-${i}` },
              React.createElement(Text, { style: styles.bullet }, "•"),
              React.createElement(Text, { style: styles.bulletText }, p)
            )
          )
        : [React.createElement(Text, { style: styles.paragraph, key: "pp-none" }, "Not available")]),

      React.createElement(Text, { style: styles.sectionTitle }, "Competitor Analysis"),
      ...(competitors.length
        ? competitors.map((c, i) =>
            React.createElement(
              View,
              { style: styles.competitorRow, key: `c-${i}` },
              React.createElement(Text, { style: styles.competitorName }, c.name),
              React.createElement(Text, { style: styles.competitorSite }, c.website)
            )
          )
        : [React.createElement(Text, { style: styles.paragraph, key: "c-none" }, "No competitors identified")]),

      React.createElement(
        Text,
        { style: styles.footer },
        `Sources analyzed: ${sources.slice(0, 6).join(", ")}${sources.length > 6 ? " ..." : ""}`
      )
    )
  );
}

export async function POST(req: NextRequest) {
  try {
    const data: ResearchResult = await req.json();
    if (!data?.company?.companyName) {
      return NextResponse.json(
        { error: "No report data provided." },
        { status: 400 }
      );
    }

    const buffer = await renderToBuffer(ReportDocument({ data }) as any);
    const filename = `${data.company.companyName.replace(/[^a-z0-9]+/gi, "-")}-report.pdf`;

    return new NextResponse(buffer, {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${filename}"`,
      },
    });
  } catch (err: any) {
    console.error(err);
    return NextResponse.json(
      { error: err.message || "Failed to generate PDF." },
      { status: 500 }
    );
  }
}

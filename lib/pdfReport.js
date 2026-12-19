function formatPdfInr(amount) {
  const num = new Intl.NumberFormat("en-IN", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(amount);
  return `INR ${num}`;
}

export async function exportScenarioPdf({
  scenarioName = "CloudWise Estimate",
  workload,
  result,
}) {
  const { jsPDF } = await import("jspdf");
  const doc = new jsPDF({ unit: "pt", format: "a4" });

  const marginX = 44;
  const pageWidth = doc.internal.pageSize.getWidth();
  const maxWidth = pageWidth - marginX * 2;
  let y = 48;

  const ensureSpace = (needed = 40) => {
    if (y + needed > 790) {
      doc.addPage();
      y = 48;
    }
  };

  // Header
  doc.setFont("helvetica", "bold");
  doc.setFontSize(18);
  doc.text("CloudWise - Architecture & Cost Report", marginX, y);
  y += 20;

  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.setTextColor(90);
  doc.text(
    `Scenario: ${scenarioName}   |   Provider: ABES Cloud   |   Generated: ${new Date().toLocaleDateString(
      "en-IN"
    )}`,
    marginX,
    y
  );
  doc.setTextColor(20);
  y += 24;

  // Workload Summary
  const input = workload || result.input || {};
  doc.setFont("helvetica", "bold");
  doc.setFontSize(12);
  doc.text("1. Workload Inputs", marginX, y);
  y += 16;

  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  const inputLine = `Users: ${input.users ?? "-"}   |   Storage: ${
    input.storageGB ?? "-"
  } GB   |   Data Out: ${input.dataOutGB ?? "-"} GB   |   VM Tier: ${
    result.costComparison?.selectedVmSize ?? input.vmSize ?? "auto"
  }`;
  doc.text(inputLine, marginX, y);
  y += 14;
  doc.text(
    `OS Control: ${input.needsOsControl ? "Yes" : "No"}   |   Data On Campus: ${
      input.dataOnCampus ? "Yes" : "No"
    }   |   Peak/Avg RPS: ${result.elasticity?.peakRps ?? "-"} / ${
      result.elasticity?.avgRps ?? "-"
    }`,
    marginX,
    y
  );
  y += 24;

  // Recommendation
  const { recommendation, costComparison, elasticity } = result;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(12);
  doc.text("2. Recommendation", marginX, y);
  y += 16;

  doc.setFontSize(11);
  doc.text(
    `${recommendation.serviceModel} on ${
      recommendation.deploymentModel
    } Cloud (Rules: ${recommendation.triggeredRules.join(", ")})`,
    marginX,
    y
  );
  y += 16;

  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  for (const reason of recommendation.reasons) {
    const cleanReason = reason.replace(/₹/g, "INR ");
    const lines = doc.splitTextToSize(`- ${cleanReason}`, maxWidth);
    ensureSpace(lines.length * 14);
    doc.text(lines, marginX, y);
    y += lines.length * 14;
  }
  y += 12;

  // Cost Table
  ensureSpace(130);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(12);
  doc.text("3. 30-Day Monthly Cost Comparison", marginX, y);
  y += 18;

  doc.setFontSize(9.5);
  doc.text("Model", marginX, y);
  doc.text("Compute", marginX + 210, y);
  doc.text("Storage", marginX + 295, y);
  doc.text("Transfer", marginX + 375, y);
  doc.text("Total", marginX + 455, y);
  y += 6;
  doc.line(marginX, y, pageWidth - marginX, y);
  y += 14;

  doc.setFont("helvetica", "normal");
  for (const row of costComparison.comparisons) {
    ensureSpace(20);
    doc.text(row.label.slice(0, 32), marginX, y);
    doc.text(formatPdfInr(row.computeCost), marginX + 210, y);
    doc.text(formatPdfInr(row.storageCost), marginX + 295, y);
    doc.text(formatPdfInr(row.transferCost), marginX + 375, y);
    doc.text(formatPdfInr(row.totalMonthlyCost), marginX + 455, y);
    y += 16;
  }
  y += 12;

  // Elasticity, Mixed Plan & Break-even
  ensureSpace(110);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(12);
  doc.text("4. Elasticity, Mixed Plan & Break-Even Summary", marginX, y);
  y += 16;

  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  const simKey =
    recommendation.serviceModel === "IaaS" ? "onDemandIaas" : "paas";
  const sim = costComparison.elasticitySimulation?.[simKey];

  if (sim) {
    const breachList = sim.slaBreachHours.length
      ? sim.slaBreachHours.map((h) => `${h}:00`).join(", ")
      : "None";
    doc.text(
      `Elasticity (${sim.modelLabel}): ${sim.overprovisioningWastePercent}% waste avoided | ${formatPdfInr(
        sim.moneySavedPerMonth
      )}/mo saved | ${sim.slaBreachCount} SLA breach hr(s) [${breachList}]`,
      marginX,
      y
    );
    y += 15;
  }

  if (costComparison.mixedPlan) {
    const m = costComparison.mixedPlan;
    doc.text(
      `Mixed IaaS Optimizer (${m.tierName}): ${m.reservedInstances} Reserved + up to ${m.maxOnDemandBurstInstances} On-Demand = ${formatPdfInr(
        m.totalMonthlyCost
      )}/mo (saves ${formatPdfInr(m.savingsVsPureOnDemand)} vs On-Demand)`,
      marginX,
      y
    );
    y += 15;
  }

  if (costComparison.breakEven) {
    const b = costComparison.breakEven;
    const beText =
      b.breakEvenMonth !== null
        ? `Break-even Month: Month ${b.breakEvenMonth} (On-Premise vs ${b.cheapestCloudLabel})`
        : `36-Month Break-Even: Cloud (${b.cheapestCloudLabel}) remains cheaper across all ${b.monthsCount} months`;
    doc.text(beText, marginX, y);
    y += 15;
  }

  doc.setFontSize(9);
  doc.setTextColor(110);
  doc.text(
    `Elasticity ratio: ${elasticity.peakToAvgRatio}x (${elasticity.pattern})`,
    marginX,
    y + 8
  );

  const safeSlug = scenarioName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  doc.save(`cloudwise-${safeSlug || "report"}.pdf`);
}

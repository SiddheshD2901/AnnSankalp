"use client";
import QualityReport from "@/app/components/QualityReport";
export default function AIReview({foodId}:{foodId:string}){return <QualityReport foodId={foodId} canAnalyze canCorrect/>}

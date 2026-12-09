"""Plotly charts."""
from __future__ import annotations

import pandas as pd
import plotly.graph_objects as go

from .tasks import TASKS

LAYOUT = dict(template="plotly_dark", paper_bgcolor="rgba(0,0,0,0)", plot_bgcolor="rgba(0,0,0,0)",
              margin=dict(l=20, r=20, t=40, b=20))


def radar(scores: dict[str, int]) -> go.Figure:
    labels = [TASKS[t]["domain"] for t in scores]
    vals = list(scores.values())
    fig = go.Figure(go.Scatterpolar(r=vals + vals[:1], theta=labels + labels[:1], fill="toself",
                                    line_color="#7C9CFF", fillcolor="rgba(124,156,255,.3)"))
    fig.update_layout(**LAYOUT, polar=dict(radialaxis=dict(range=[0, 100], showline=False)),
                      showlegend=False, title="Latest domain scores (higher = better)", height=380)
    return fig


def score_trend(df: pd.DataFrame) -> go.Figure:
    fig = go.Figure()
    for task, g in df.groupby("task"):
        fig.add_scatter(x=g["ts"], y=g["score"], mode="lines+markers", name=TASKS[task]["domain"])
    fig.update_layout(**LAYOUT, title="Domain scores over time", yaxis=dict(range=[0, 100]), height=380,
                      legend=dict(orientation="h", y=-0.2))
    return fig


def checkin_trend(df: pd.DataFrame) -> go.Figure:
    fig = go.Figure()
    for col, name in [("mood", "Mood"), ("energy", "Energy"), ("focus", "Focus")]:
        if col in df:
            fig.add_scatter(x=df["ts"], y=df[col], mode="lines+markers", name=name)
    fig.update_layout(**LAYOUT, title="Daily check-ins (1-5)", yaxis=dict(range=[0.5, 5.5]), height=340,
                      legend=dict(orientation="h", y=-0.2))
    return fig


def asrs_bars(result: dict) -> go.Figure:
    fig = go.Figure(go.Bar(x=["Inattention", "Hyperactivity / impulsivity"],
                           y=[result["inattention_pct"], result["hyperactivity_pct"]],
                           marker_color=["#7C9CFF", "#F59E0B"], text=[f"{result['inattention_pct']}%",
                                                                      f"{result['hyperactivity_pct']}%"],
                           textposition="outside"))
    fig.update_layout(**LAYOUT, yaxis=dict(range=[0, 110], title="% of maximum"), height=320,
                      title="ASRS symptom load")
    return fig


def rt_distribution(trials: list[dict]) -> go.Figure:
    rts = [t["rt"] for t in trials if t.get("is_target") and t.get("rt") is not None]
    fig = go.Figure(go.Histogram(x=rts, nbinsx=20, marker_color="#7C9CFF"))
    fig.update_layout(**LAYOUT, title="Your reaction times (ms)", height=300, bargap=0.05)
    return fig

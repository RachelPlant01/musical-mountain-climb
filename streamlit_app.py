import streamlit as st
import streamlit.components.v1 as components
from pathlib import Path

st.set_page_config(page_title="The Musical Mountain Climb", page_icon="🏔️", layout="wide")

# Strip Streamlit's own padding and chrome so the app fills the page.
st.markdown(
    """
    <style>
        .block-container { padding-top: 1rem; padding-bottom: 0; }
        #MainMenu, header, footer { visibility: hidden; }
    </style>
    """,
    unsafe_allow_html=True,
)

app_html = Path(__file__).parent.joinpath("index.html").read_text(encoding="utf-8")
components.html(app_html, height=1300, scrolling=True)

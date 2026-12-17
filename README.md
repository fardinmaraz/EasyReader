# EasyReader

Read EPUBs and PDFs, keep a vocabulary notebook, create fillable worksheets and annotate PDFs in class.

[Open the website](https://fardinmaraz.github.io/easyreader/) · [Download ZIP](https://github.com/fardinmaraz/easyreader/raw/main/EasyReader.zip) · [Debian or Ubuntu installer](https://github.com/fardinmaraz/easyreader/raw/main/easyreader_1.0.0_all.deb)

![EasyReader in two-page mode](spread.png)

## Getting started

Extract EasyReader.zip and open EasyReader.html with a modern browser. On Debian or Ubuntu the unsigned .deb adds a menu entry that launches your default browser. No server or account is required to read local books.

Press F for full screen, B for bookmarks and the arrow keys to turn pages. Choose Continuous in Aa for scrolling. Use Ctrl and the wheel to zoom.

Browser storage is local to the device, profile and site. Back up notebooks and download edited documents before clearing browser data. An .easyreader project contains original documents, including removed pages. Give students exported PDFs.

## Hosting

Serve these files together over HTTPS. GitHub Pages can publish the root of main. To try locally run `python3 -m http.server 8000` in this folder and visit http://localhost:8000/. Change the version in sw.js on each release so returning visitors refresh their offline cache.

The standalone reader includes embedded dependencies and WordNet data. See [third-party notices](notices.txt). Download integrity hashes are in [SHA256SUMS.txt](SHA256SUMS.txt).

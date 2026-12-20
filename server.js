    const renderPreviewUrl = `${req.protocol}://${req.get("host")}/s/${slug}`;
    return res.json({
      ok: true,
      slug,
      url: `https://${slug}`
    });

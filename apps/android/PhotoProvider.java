package io.github.induchetkuri25.codeorigin;

import android.content.*;
import android.database.*;
import android.net.Uri;
import android.os.ParcelFileDescriptor;
import android.provider.OpenableColumns;
import java.io.*;

// The camera receives access to this one temporary JPEG, never a directory.
public final class PhotoProvider extends ContentProvider {
    static final Uri PHOTO = Uri.parse("content://io.github.induchetkuri25.codeorigin.capture/question.jpg");
    static File file(Context context) { return new File(context.getCacheDir(),"question.jpg"); }
    public boolean onCreate() { return true; }
    public String getType(Uri uri) { return PHOTO.equals(uri) ? "image/jpeg" : null; }
    public ParcelFileDescriptor openFile(Uri uri, String mode) throws FileNotFoundException {
        if (!PHOTO.equals(uri)) throw new FileNotFoundException();
        return ParcelFileDescriptor.open(file(getContext()),ParcelFileDescriptor.parseMode(mode));
    }
    public Cursor query(Uri uri,String[] projection,String selection,String[] args,String order) {
        if (!PHOTO.equals(uri)) return null;
        String[] columns=projection!=null ? projection : new String[]{OpenableColumns.DISPLAY_NAME,OpenableColumns.SIZE};
        MatrixCursor cursor = new MatrixCursor(columns);
        MatrixCursor.RowBuilder row=cursor.newRow();
        for(String key:columns) {
            if(OpenableColumns.DISPLAY_NAME.equals(key)) row.add("question.jpg");
            else if(OpenableColumns.SIZE.equals(key)) row.add(file(getContext()).length());
            else row.add(null);
        }
        return cursor;
    }
    public Uri insert(Uri uri,ContentValues values){throw new UnsupportedOperationException();}
    public int delete(Uri uri,String s,String[] args){throw new UnsupportedOperationException();}
    public int update(Uri uri,ContentValues v,String s,String[] args){throw new UnsupportedOperationException();}
}
